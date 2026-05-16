-- =============================================================================
-- CRM Аптека — начальная схема БД (production-ready)
-- СУБД: PostgreSQL 14+
-- Пароли: хранятся только в виде хеша (bcrypt/argon2 на уровне приложения)
-- =============================================================================

SET client_encoding = 'UTF8';

-- -----------------------------------------------------------------------------
-- Роли пользователей (RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id          SMALLSERIAL PRIMARY KEY,
    slug        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(128) NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_roles_slug ON roles(slug);

COMMENT ON TABLE roles IS 'Роли для разграничения прав доступа';

-- -----------------------------------------------------------------------------
-- Пользователи (авторизация: только хеш пароля, не plaintext)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id                BIGSERIAL PRIMARY KEY,
    email             VARCHAR(255) NOT NULL,
    password_hash     VARCHAR(255) NOT NULL,
    full_name        VARCHAR(255) NOT NULL,
    role_id          SMALLINT     NOT NULL REFERENCES roles(id),
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    email_confirmed_at TIMESTAMPTZ,
    last_login_at    TIMESTAMPTZ,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE UNIQUE INDEX idx_users_email ON users(LOWER(email));
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;

COMMENT ON COLUMN users.password_hash IS 'Хранить только хеш (bcrypt/argon2). Никогда не сохранять пароль в открытом виде.';

-- -----------------------------------------------------------------------------
-- Refresh-токены (для JWT refresh, опционально)
-- -----------------------------------------------------------------------------
CREATE TABLE refresh_tokens (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at) WHERE revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- Аптеки
-- -----------------------------------------------------------------------------
CREATE TABLE pharmacies (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    address       VARCHAR(512),
    city          VARCHAR(128),
    phone         VARCHAR(32),
    status        VARCHAR(20)  NOT NULL DEFAULT 'active',
    working_hours VARCHAR(64),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_pharmacy_status CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX idx_pharmacies_status ON pharmacies(status);
CREATE INDEX idx_pharmacies_city ON pharmacies(city);
CREATE INDEX idx_pharmacies_name ON pharmacies(name);

-- -----------------------------------------------------------------------------
-- Сотрудники (фармацевты, провизоры)
-- -----------------------------------------------------------------------------
CREATE TABLE employees (
    id         BIGSERIAL PRIMARY KEY,
    full_name  VARCHAR(255) NOT NULL,
    role_slug  VARCHAR(32)  NOT NULL,
    phone      VARCHAR(32),
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employees_role ON employees(role_slug);
CREATE INDEX idx_employees_active ON employees(is_active) WHERE is_active = TRUE;

-- Связь сотрудников с аптеками (многие ко многим)
CREATE TABLE pharmacy_employees (
    pharmacy_id BIGINT NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    PRIMARY KEY (pharmacy_id, employee_id)
);

CREATE INDEX idx_pharmacy_employees_employee ON pharmacy_employees(employee_id);

-- -----------------------------------------------------------------------------
-- Смены
-- -----------------------------------------------------------------------------
CREATE TABLE shifts (
    id         BIGSERIAL PRIMARY KEY,
    pharmacy_id BIGINT      NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ  NOT NULL,
    ended_at   TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_shift_ended CHECK (ended_at IS NULL OR ended_at > started_at)
);

CREATE INDEX idx_shifts_pharmacy ON shifts(pharmacy_id);
CREATE INDEX idx_shifts_started ON shifts(pharmacy_id, started_at DESC);

-- Участники смены
CREATE TABLE shift_employees (
    id          BIGSERIAL PRIMARY KEY,
    shift_id    BIGINT     NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
    employee_id BIGINT     NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    started_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    left_at     TIMESTAMPTZ,
    UNIQUE (shift_id, employee_id)
);

CREATE INDEX idx_shift_employees_shift ON shift_employees(shift_id);
CREATE INDEX idx_shift_employees_employee ON shift_employees(employee_id);

-- -----------------------------------------------------------------------------
-- Справочник товаров (препаратов)
-- -----------------------------------------------------------------------------
CREATE TABLE products (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(512) NOT NULL,
    barcode       VARCHAR(32)  NOT NULL,
    unit          VARCHAR(16)  NOT NULL DEFAULT 'шт.',
    default_price DECIMAL(14, 2) NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_name ON products(name);

-- -----------------------------------------------------------------------------
-- Остатки по аптекам (препараты в аптеке + полка)
-- -----------------------------------------------------------------------------
CREATE TABLE pharmacy_product_balance (
    pharmacy_id BIGINT         NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    product_id  BIGINT         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity    INTEGER        NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    shelf       VARCHAR(32),
    updated_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    PRIMARY KEY (pharmacy_id, product_id)
);

CREATE INDEX idx_pharmacy_balance_product ON pharmacy_product_balance(product_id);

-- -----------------------------------------------------------------------------
-- Клиенты (карты лояльности / регулярные покупатели)
-- -----------------------------------------------------------------------------
CREATE TABLE clients (
    id         BIGSERIAL PRIMARY KEY,
    full_name  VARCHAR(255) NOT NULL,
    phone      VARCHAR(32),
    email      VARCHAR(255),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_phone ON clients(phone);

-- -----------------------------------------------------------------------------
-- Заказы (продажи)
-- -----------------------------------------------------------------------------
CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    pharmacy_id BIGINT      NOT NULL REFERENCES pharmacies(id) ON DELETE RESTRICT,
    client_id   BIGINT      REFERENCES clients(id) ON DELETE SET NULL,
    user_id     BIGINT      REFERENCES users(id) ON DELETE SET NULL,
    total       DECIMAL(14, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_order_status CHECK (status IN ('pending', 'completed', 'cancelled'))
);

CREATE INDEX idx_orders_pharmacy ON orders(pharmacy_id);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_client ON orders(client_id);

-- Позиции заказа
CREATE TABLE order_items (
    id         BIGSERIAL PRIMARY KEY,
    order_id   BIGINT     NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT     NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity   INTEGER   NOT NULL CHECK (quantity > 0),
    price      DECIMAL(14, 2) NOT NULL CHECK (price >= 0)
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- -----------------------------------------------------------------------------
-- Поставщики
-- -----------------------------------------------------------------------------
CREATE TABLE suppliers (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    inn           VARCHAR(12),
    phone         VARCHAR(32),
    contact_name  VARCHAR(255),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_suppliers_inn ON suppliers(inn);

-- -----------------------------------------------------------------------------
-- Заявки на закупку
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_orders (
    id           BIGSERIAL PRIMARY KEY,
    supplier_id  BIGINT      NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    order_date   DATE        NOT NULL,
    total        DECIMAL(14, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    status       VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_purchase_status CHECK (status IN ('pending', 'confirmed', 'delivered', 'cancelled'))
);

CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_purchase_orders_date ON purchase_orders(order_date DESC);
CREATE INDEX idx_purchase_orders_status ON purchase_orders(status);

-- Позиции заявки на закупку
CREATE TABLE purchase_order_items (
    id               BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT     NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id       BIGINT     NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity         INTEGER    NOT NULL CHECK (quantity > 0),
    price            DECIMAL(14, 2) NOT NULL CHECK (price >= 0)
);

CREATE INDEX idx_purchase_order_items_order ON purchase_order_items(purchase_order_id);
CREATE INDEX idx_purchase_order_items_product ON purchase_order_items(product_id);

-- -----------------------------------------------------------------------------
-- Поставки (приходы)
-- -----------------------------------------------------------------------------
CREATE TABLE deliveries (
    id               BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT      NOT NULL REFERENCES purchase_orders(id) ON DELETE RESTRICT,
    received_at      TIMESTAMPTZ,
    status           VARCHAR(20)  NOT NULL DEFAULT 'expected',
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_delivery_status CHECK (status IN ('expected', 'received', 'cancelled'))
);

CREATE INDEX idx_deliveries_purchase_order ON deliveries(purchase_order_id);
CREATE INDEX idx_deliveries_status ON deliveries(status);

-- -----------------------------------------------------------------------------
-- Инкассация
-- -----------------------------------------------------------------------------
CREATE TABLE encashments (
    id          BIGSERIAL PRIMARY KEY,
    pharmacy_id BIGINT      NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount      DECIMAL(14, 2) NOT NULL CHECK (amount > 0),
    comment     TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_encashments_pharmacy ON encashments(pharmacy_id);
CREATE INDEX idx_encashments_created ON encashments(pharmacy_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- Инвентаризация (снимки остатков)
-- -----------------------------------------------------------------------------
CREATE TABLE inventory_snapshots (
    id          BIGSERIAL PRIMARY KEY,
    pharmacy_id BIGINT     NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by  BIGINT     REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_inventory_snapshots_pharmacy ON inventory_snapshots(pharmacy_id);
CREATE INDEX idx_inventory_snapshots_created ON inventory_snapshots(created_at DESC);

CREATE TABLE inventory_snapshot_items (
    id          BIGSERIAL PRIMARY KEY,
    snapshot_id BIGINT     NOT NULL REFERENCES inventory_snapshots(id) ON DELETE CASCADE,
    product_id  BIGINT     NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    system_qty  INTEGER    NOT NULL DEFAULT 0 CHECK (system_qty >= 0),
    fact_qty    INTEGER    NOT NULL CHECK (fact_qty >= 0)
);

CREATE INDEX idx_inventory_snapshot_items_snapshot ON inventory_snapshot_items(snapshot_id);

-- -----------------------------------------------------------------------------
-- Триггер обновления updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_pharmacies_updated_at
    BEFORE UPDATE ON pharmacies FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_employees_updated_at
    BEFORE UPDATE ON employees FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_products_updated_at
    BEFORE UPDATE ON products FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_orders_updated_at
    BEFORE UPDATE ON orders FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_suppliers_updated_at
    BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_purchase_orders_updated_at
    BEFORE UPDATE ON purchase_orders FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_pharmacy_product_balance_updated_at
    BEFORE UPDATE ON pharmacy_product_balance FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_clients_updated_at
    BEFORE UPDATE ON clients FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- -----------------------------------------------------------------------------
-- Начальные данные: роли
-- -----------------------------------------------------------------------------
INSERT INTO roles (slug, name, description) VALUES
    ('admin',      'Администратор', 'Полный доступ'),
    ('manager',    'Менеджер',     'Управление аптеками, закупками, отчёты'),
    ('pharmacist', 'Фармацевт',    'Продажи, касса, смена в аптеке'),
    ('provisor',   'Провизор',     'Провизор аптеки');
