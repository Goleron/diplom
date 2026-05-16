-- =============================================================================
-- CRM Аптека — складские слоты (стойки/ячейки), раскладка и журнал изменений
-- PostgreSQL 14+
-- Выполнять после 001_initial.sql (и последовательно после предыдущих миграций)
-- =============================================================================

SET client_encoding = 'UTF8';

-- -----------------------------------------------------------------------------
-- Физические слоты хранения в разрезе аптеки (один слот — одна «ячейка»)
-- product_id: текущий размещённый SKU (NULL — слот свободен)
-- -----------------------------------------------------------------------------
CREATE TABLE warehouse_slots (
    id             BIGSERIAL PRIMARY KEY,
    pharmacy_id    BIGINT        NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    code           VARCHAR(32)   NOT NULL,
    zone           VARCHAR(64),
    pick_priority  INTEGER       NOT NULL DEFAULT 100,
    product_id     BIGINT        REFERENCES products(id) ON DELETE SET NULL,
    note           VARCHAR(500),
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_warehouse_slot_code UNIQUE (pharmacy_id, code),
    CONSTRAINT chk_warehouse_pick_priority CHECK (pick_priority >= 0)
);

CREATE INDEX idx_warehouse_slots_pharmacy ON warehouse_slots(pharmacy_id);
CREATE INDEX idx_warehouse_slots_pharmacy_priority ON warehouse_slots(pharmacy_id, pick_priority ASC, id ASC);
CREATE INDEX idx_warehouse_slots_product ON warehouse_slots(product_id) WHERE product_id IS NOT NULL;

COMMENT ON TABLE warehouse_slots IS 'Слоты склада/торгового зала: код ячейки, приоритет отбора, текущий товар';
COMMENT ON COLUMN warehouse_slots.pick_priority IS 'Меньше значение — выше приоритет размещения «горячих» позиций ближе к отбору';
COMMENT ON COLUMN warehouse_slots.product_id IS 'Товар в слоте; NULL — слот пуст';

-- Один активный «основной» слот на товар в рамках аптеки (упрощённая модель подбора)
CREATE UNIQUE INDEX uq_warehouse_slot_one_product_per_pharmacy
    ON warehouse_slots (pharmacy_id, product_id)
    WHERE product_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Журнал операций по слотам (аудит для отчётности и мобильного клиента позже)
-- -----------------------------------------------------------------------------
CREATE TABLE warehouse_slot_events (
    id                  BIGSERIAL PRIMARY KEY,
    slot_id             BIGINT       NOT NULL REFERENCES warehouse_slots(id) ON DELETE CASCADE,
    pharmacy_id         BIGINT       NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    action              VARCHAR(24)  NOT NULL,
    product_id          BIGINT       REFERENCES products(id) ON DELETE SET NULL,
    previous_product_id BIGINT       REFERENCES products(id) ON DELETE SET NULL,
    user_id             BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    payload             JSONB,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_warehouse_slot_event_action CHECK (action IN (
        'slot_created',
        'slot_updated',
        'product_assigned',
        'product_cleared',
        'auto_layout'
    ))
);

CREATE INDEX idx_warehouse_slot_events_slot ON warehouse_slot_events(slot_id);
CREATE INDEX idx_warehouse_slot_events_pharmacy_time ON warehouse_slot_events(pharmacy_id, created_at DESC);
CREATE INDEX idx_warehouse_slot_events_user ON warehouse_slot_events(user_id) WHERE user_id IS NOT NULL;

COMMENT ON TABLE warehouse_slot_events IS 'История назначений товара на слот и автоматической раскладки';

-- -----------------------------------------------------------------------------
-- Начальные слоты для каждой аптеки (если ещё нет ни одного слота)
-- -----------------------------------------------------------------------------
INSERT INTO warehouse_slots (pharmacy_id, code, zone, pick_priority, product_id)
SELECT p.id, v.code, v.zone, v.pick_priority, NULL::bigint
FROM pharmacies p
CROSS JOIN (VALUES
    ('A1', 'Зона A', 1),
    ('A2', 'Зона A', 2),
    ('A3', 'Зона A', 3),
    ('A4', 'Зона A', 4),
    ('A5', 'Зона A', 5),
    ('B1', 'Зона B', 10),
    ('B2', 'Зона B', 11),
    ('B3', 'Зона B', 12)
) AS v(code, zone, pick_priority)
WHERE NOT EXISTS (SELECT 1 FROM warehouse_slots ws WHERE ws.pharmacy_id = p.id);

-- -----------------------------------------------------------------------------
-- Демо-привязка: топ по остатку в аптеке → первые свободные слоты по приоритету
-- (не трогает слоты, если в аптеке уже что-то назначено вручную)
-- -----------------------------------------------------------------------------
WITH slots_ranked AS (
    SELECT
        id,
        pharmacy_id,
        ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY pick_priority ASC, id ASC) AS rn
    FROM warehouse_slots
    WHERE product_id IS NULL
),
stock_ranked AS (
    SELECT
        pharmacy_id,
        product_id,
        ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY quantity DESC, product_id ASC) AS rn
    FROM pharmacy_product_balance
    WHERE quantity > 0
),
pairs AS (
    SELECT s.id AS slot_id, s.pharmacy_id, st.product_id
    FROM slots_ranked s
    INNER JOIN stock_ranked st
        ON st.pharmacy_id = s.pharmacy_id AND st.rn = s.rn
    WHERE s.rn <= 8
)
UPDATE warehouse_slots ws
SET
    product_id = p.product_id,
    updated_at = NOW()
FROM pairs p
WHERE ws.id = p.slot_id
  AND ws.product_id IS NULL;

-- Синхронизация поля shelf в остатках с кодом слота (для совместимости с существующим UI)
UPDATE pharmacy_product_balance ppb
SET
    shelf = ws.code,
    updated_at = NOW()
FROM warehouse_slots ws
WHERE ws.pharmacy_id = ppb.pharmacy_id
  AND ws.product_id = ppb.product_id;
