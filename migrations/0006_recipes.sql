-- Recipe management keeps its records in the existing pos_records table
-- (kinds: recipe_ingredient, recipe_prep, recipe). This migration only adds
-- the guard that one live recipe exists per menu item.
CREATE UNIQUE INDEX IF NOT EXISTS myengga_recipe_menu ON pos_records(company_id,site_id,json_extract(body,'$.menuId')) WHERE kind='recipe' AND deleted_at IS NULL;
