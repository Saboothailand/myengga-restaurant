-- Dedicated cashier identities; existing employee credentials remain unchanged.
CREATE UNIQUE INDEX pos_cashier_username ON pos_records(company_id,site_id,lower(json_extract(body,'$.username'))) WHERE kind='cashier_account' AND deleted_at IS NULL;
