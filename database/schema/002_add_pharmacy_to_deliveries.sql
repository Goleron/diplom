-- Добавляем pharmacy_id в deliveries для указания аптеки прихода товара
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT REFERENCES pharmacies(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_deliveries_pharmacy ON deliveries(pharmacy_id);