export const relationships=[
  {
    "name": "m31_site_theme_versions_company_id_fkey",
    "table": "m31_site_theme_versions",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_theme_versions_site_company_fk",
    "table": "m31_site_theme_versions",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_theme_versions_site_id_fkey",
    "table": "m31_site_theme_versions",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_theme_versions_theme_id_fkey",
    "table": "m31_site_theme_versions",
    "columns": [
      "theme_id"
    ],
    "parent": "m31_site_themes",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_themes_company_id_fkey",
    "table": "m31_site_themes",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_themes_published_version_fk",
    "table": "m31_site_themes",
    "columns": [
      "published_version_id"
    ],
    "parent": "m31_site_theme_versions",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_themes_site_company_fk",
    "table": "m31_site_themes",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_themes_site_id_fkey",
    "table": "m31_site_themes",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "shop_coupons_company_id_fkey",
    "table": "shop_coupons",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_redirects_company_id_fkey",
    "table": "m31_shop_redirects",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_newsletter_subscribers_company_id_fkey",
    "table": "m31_shop_newsletter_subscribers",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_newsletter_subscribers_site_id_fkey",
    "table": "m31_shop_newsletter_subscribers",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_saved_theme_templates_company_id_fkey",
    "table": "m31_site_saved_theme_templates",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_saved_theme_templates_site_company_fkey",
    "table": "m31_site_saved_theme_templates",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_saved_theme_templates_site_id_fkey",
    "table": "m31_site_saved_theme_templates",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_posts_author_member_id_fkey",
    "table": "m31_site_posts",
    "columns": [
      "author_member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_posts_board_id_fkey",
    "table": "m31_site_posts",
    "columns": [
      "board_id"
    ],
    "parent": "m31_site_boards",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_posts_company_id_fkey",
    "table": "m31_site_posts",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_posts_deleted_by_fkey",
    "table": "m31_site_posts",
    "columns": [
      "deleted_by"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_level_defs_company_id_fkey",
    "table": "m31_site_member_level_defs",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_level_history_changed_by_fkey",
    "table": "m31_site_member_level_history",
    "columns": [
      "changed_by"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_level_history_company_id_fkey",
    "table": "m31_site_member_level_history",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_level_history_member_id_fkey",
    "table": "m31_site_member_level_history",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_site_config_company_id_fkey",
    "table": "m31_commerce_site_config",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_site_config_site_company_fkey",
    "table": "m31_commerce_site_config",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_site_config_site_id_fkey",
    "table": "m31_commerce_site_config",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_site_products_company_id_fkey",
    "table": "m31_shop_site_products",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_site_products_product_id_fkey",
    "table": "m31_shop_site_products",
    "columns": [
      "product_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_site_products_site_id_fkey",
    "table": "m31_shop_site_products",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_reviews_company_id_fkey",
    "table": "m31_shop_product_reviews",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_reviews_member_id_fkey",
    "table": "m31_shop_product_reviews",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_reviews_product_id_fkey",
    "table": "m31_shop_product_reviews",
    "columns": [
      "product_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_reviews_site_id_fkey",
    "table": "m31_shop_product_reviews",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_questions_answered_by_fkey",
    "table": "m31_shop_product_questions",
    "columns": [
      "answered_by"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_questions_company_id_fkey",
    "table": "m31_shop_product_questions",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_questions_member_id_fkey",
    "table": "m31_shop_product_questions",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_questions_product_id_fkey",
    "table": "m31_shop_product_questions",
    "columns": [
      "product_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_questions_site_id_fkey",
    "table": "m31_shop_product_questions",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_post_material_lines_company_id_fkey",
    "table": "m31_site_post_material_lines",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_post_material_lines_post_id_fkey",
    "table": "m31_site_post_material_lines",
    "columns": [
      "post_id"
    ],
    "parent": "m31_site_posts",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_post_material_lines_product_id_fkey",
    "table": "m31_site_post_material_lines",
    "columns": [
      "product_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_post_material_lines_site_id_fkey",
    "table": "m31_site_post_material_lines",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_menus_board_id_fkey",
    "table": "m31_site_menus",
    "columns": [
      "board_id"
    ],
    "parent": "m31_site_boards",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_menus_company_id_fkey",
    "table": "m31_site_menus",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_comments_author_member_id_fkey",
    "table": "m31_site_comments",
    "columns": [
      "author_member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_comments_company_id_fkey",
    "table": "m31_site_comments",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_comments_parent_id_fkey",
    "table": "m31_site_comments",
    "columns": [
      "parent_id"
    ],
    "parent": "m31_site_comments",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_comments_post_id_fkey",
    "table": "m31_site_comments",
    "columns": [
      "post_id"
    ],
    "parent": "m31_site_posts",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_products_category_company_fkey",
    "table": "m31_shop_products",
    "columns": [
      "category_id",
      "company_id"
    ],
    "parent": "m31_shop_categories",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_products_company_id_fkey",
    "table": "m31_shop_products",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_board_groups_company_id_fkey",
    "table": "m31_site_board_groups",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_categories_company_id_fkey",
    "table": "m31_shop_categories",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_categories_parent_company_fkey",
    "table": "m31_shop_categories",
    "columns": [
      "parent_id",
      "company_id"
    ],
    "parent": "m31_shop_categories",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_secret_post_audit_company_id_fkey",
    "table": "m31_site_secret_post_audit",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_widgets_company_id_fkey",
    "table": "m31_site_widgets",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_members_company_id_fkey",
    "table": "m31_site_members",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_members_user_id_fkey",
    "table": "m31_site_members",
    "columns": [
      "user_id"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_config_company_id_fkey",
    "table": "m31_site_config",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_config_updated_by_fkey",
    "table": "m31_site_config",
    "columns": [
      "updated_by"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_boards_company_id_fkey",
    "table": "m31_site_boards",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_boards_site_id_fkey",
    "table": "m31_site_boards",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_hosts_company_id_fkey",
    "table": "m31_site_hosts",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_hosts_site_company_fkey",
    "table": "m31_site_hosts",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_hosts_site_id_fkey",
    "table": "m31_site_hosts",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_variants_company_id_fkey",
    "table": "m31_shop_product_variants",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_product_variants_product_company_fkey",
    "table": "m31_shop_product_variants",
    "columns": [
      "product_id",
      "company_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_inventory_units_company_id_fkey",
    "table": "m31_shop_inventory_units",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_inventory_units_variant_company_fkey",
    "table": "m31_shop_inventory_units",
    "columns": [
      "variant_id",
      "company_id"
    ],
    "parent": "m31_shop_product_variants",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_inventory_balances_company_id_fkey",
    "table": "m31_shop_inventory_balances",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_inventory_balances_unit_company_fkey",
    "table": "m31_shop_inventory_balances",
    "columns": [
      "unit_id",
      "company_id"
    ],
    "parent": "m31_shop_inventory_units",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_stock_moves_company_id_fkey",
    "table": "m31_shop_stock_moves",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_stock_moves_created_by_fkey",
    "table": "m31_shop_stock_moves",
    "columns": [
      "created_by"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_stock_moves_unit_company_fkey",
    "table": "m31_shop_stock_moves",
    "columns": [
      "unit_id",
      "company_id"
    ],
    "parent": "m31_shop_inventory_units",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_staff_grants_company_id_fkey",
    "table": "m31_site_staff_grants",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_promotion_rules_company_id_fkey",
    "table": "m31_shop_promotion_rules",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_private_company_id_fkey",
    "table": "m31_shop_order_private",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_private_order_company_fkey",
    "table": "m31_shop_order_private",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_orders_company_id_fkey",
    "table": "m31_shop_orders",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_orders_customer_id_fkey",
    "table": "m31_shop_orders",
    "columns": [
      "customer_id"
    ],
    "parent": "m31_commerce_customers",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_orders_member_id_fkey",
    "table": "m31_shop_orders",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_orders_site_id_fkey",
    "table": "m31_shop_orders",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_items_company_id_fkey",
    "table": "m31_shop_order_items",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_items_order_company_fkey",
    "table": "m31_shop_order_items",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_order_items_product_company_fkey",
    "table": "m31_shop_order_items",
    "columns": [
      "product_id",
      "company_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_order_items_variant_company_fkey",
    "table": "m31_shop_order_items",
    "columns": [
      "variant_id",
      "company_id"
    ],
    "parent": "m31_shop_product_variants",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_payment_config_company_id_fkey",
    "table": "m31_shop_payment_config",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_payment_events_company_id_fkey",
    "table": "m31_shop_payment_events",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_payment_events_order_company_fkey",
    "table": "m31_shop_payment_events",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_shipments_company_id_fkey",
    "table": "m31_shop_shipments",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_shipments_order_company_fkey",
    "table": "m31_shop_shipments",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_site_pages_company_id_fkey",
    "table": "m31_site_pages",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_pages_site_id_fkey",
    "table": "m31_site_pages",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_discount_applications_company_id_fkey",
    "table": "m31_shop_order_discount_applications",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_discount_applications_order_company_fkey",
    "table": "m31_shop_order_discount_applications",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_order_discount_allocations_application_fkey",
    "table": "m31_shop_order_discount_allocations",
    "columns": [
      "application_id",
      "company_id"
    ],
    "parent": "m31_shop_order_discount_applications",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_order_discount_allocations_company_id_fkey",
    "table": "m31_shop_order_discount_allocations",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_order_discount_allocations_item_fkey",
    "table": "m31_shop_order_discount_allocations",
    "columns": [
      "order_item_id",
      "company_id"
    ],
    "parent": "m31_shop_order_items",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_shop_order_discount_allocations_order_company_fkey",
    "table": "m31_shop_order_discount_allocations",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_order_audit_events_company_id_fkey",
    "table": "m31_order_audit_events",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_code_sequences_company_id_fkey",
    "table": "m31_site_code_sequences",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_points_company_id_fkey",
    "table": "m31_site_member_points",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_points_member_id_fkey",
    "table": "m31_site_member_points",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_points_user_id_fkey",
    "table": "m31_site_member_points",
    "columns": [
      "user_id"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_customers_auth_user_id_fkey",
    "table": "m31_commerce_customers",
    "columns": [
      "auth_user_id"
    ],
    "parent": "auth.users",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_customers_company_id_fkey",
    "table": "m31_commerce_customers",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_sites_company_id_fkey",
    "table": "m31_commerce_sites",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_site_credentials_company_id_fkey",
    "table": "m31_commerce_site_credentials",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_site_credentials_site_id_fkey",
    "table": "m31_commerce_site_credentials",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_number_counters_company_id_fkey",
    "table": "m31_commerce_number_counters",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_payments_company_id_fkey",
    "table": "m31_commerce_payments",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_payments_order_company_fkey",
    "table": "m31_commerce_payments",
    "columns": [
      "order_id",
      "company_id"
    ],
    "parent": "m31_shop_orders",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_payments_site_id_fkey",
    "table": "m31_commerce_payments",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_carts_company_id_fkey",
    "table": "m31_commerce_carts",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_carts_member_id_fkey",
    "table": "m31_commerce_carts",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_carts_site_company_fkey",
    "table": "m31_commerce_carts",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_carts_site_id_fkey",
    "table": "m31_commerce_carts",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_cart_id_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "cart_id"
    ],
    "parent": "m31_commerce_carts",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_cart_scope_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "cart_id",
      "company_id",
      "site_id"
    ],
    "parent": "m31_commerce_carts",
    "parentColumns": [
      "id",
      "company_id",
      "site_id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_company_id_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_product_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "product_id",
      "company_id"
    ],
    "parent": "m31_shop_products",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_site_company_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "site_id",
      "company_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_site_id_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "site_id"
    ],
    "parent": "m31_commerce_sites",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_cart_lines_variant_fkey",
    "table": "m31_commerce_cart_lines",
    "columns": [
      "variant_id",
      "company_id"
    ],
    "parent": "m31_shop_product_variants",
    "parentColumns": [
      "id",
      "company_id"
    ]
  },
  {
    "name": "m31_commerce_ops_settings_company_id_fkey",
    "table": "m31_commerce_ops_settings",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_order_idempotency_keys_company_id_fkey",
    "table": "m31_order_idempotency_keys",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_payment_settings_company_id_fkey",
    "table": "m31_commerce_payment_settings",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_shop_vat_invoices_company_id_fkey",
    "table": "m31_shop_vat_invoices",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_loyalty_settings_company_id_fkey",
    "table": "m31_commerce_loyalty_settings",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_commerce_shipping_settings_company_id_fkey",
    "table": "m31_commerce_shipping_settings",
    "columns": [
      "company_id"
    ],
    "parent": "companies",
    "parentColumns": [
      "id"
    ]
  },
  {
    "name": "m31_site_member_consents_member_id_fkey",
    "table": "m31_site_member_consents",
    "columns": [
      "member_id"
    ],
    "parent": "m31_site_members",
    "parentColumns": [
      "id"
    ]
  }
];
