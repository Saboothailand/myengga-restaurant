-- No account, password, production menu or order is seeded. Policies and kitchen
-- accounts reuse scoped pos_records + record revisions/audit (0003).
CREATE UNIQUE INDEX IF NOT EXISTS pos_kitchen_account_code
ON pos_records(company_id,site_id,json_extract(body,'$.code'))
WHERE kind='kitchen_account' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS pos_kitchen_order_updated
ON pos_records(company_id,site_id,updated_at)
WHERE kind='order' AND deleted_at IS NULL AND json_type(body,'$.kitchenTickets')='array';
