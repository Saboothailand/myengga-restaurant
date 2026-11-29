import {additionalSchema} from './additional-schema.mjs';
import {analyticsSchema} from './analytics-schema.mjs';
export const schema = {
  "m31_commerce_cart_lines": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "cart_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "variant_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "quantity": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "add_idempotency_key": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "source_metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_carts": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_token_hash": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'active'::text"
      },
      "expires_at": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_customers": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "customer_number": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "auth_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_loyalty_settings": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "scope": {
        "kind": "text",
        "nullable": false,
        "default": "'platform'::text"
      },
      "earn_rate_pct": {
        "kind": "decimal",
        "nullable": false,
        "default": "1"
      },
      "point_value_thb": {
        "kind": "decimal",
        "nullable": false,
        "default": "1"
      },
      "guest_nudge_headline_en": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_body_en": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_cta_en": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_headline_th": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_body_th": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_cta_th": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_headline_ko": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_body_ko": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_nudge_cta_ko": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "signup_bonus_points": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_number_counters": {
    "columns": {
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "counter_kind": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "bucket_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "last_value": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "company_id",
      "counter_kind",
      "bucket_key"
    ]
  },
  "m31_commerce_ops_settings": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "notify_email": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "telegram_enabled": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "telegram_extra_chat_id": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_payment_settings": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "scope": {
        "kind": "text",
        "nullable": false,
        "default": "'platform'::text"
      },
      "qr_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "slip_enabled": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "slip_instructions_en": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "slip_instructions_th": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "slip_instructions_ko": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "receiving_bank_account_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "receiving_bank_code": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "receiving_bank_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "receiving_account_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "receiving_account_number": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "qr_storage_path": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "qr_sha256": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "qr_content_type": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_payments": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "method": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "amount": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "currency": {
        "kind": "text",
        "nullable": false,
        "default": "'THB'::text"
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'pending'::text"
      },
      "provider_reference": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_shipping_settings": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "scope": {
        "kind": "text",
        "nullable": false,
        "default": "'platform'::text"
      },
      "carriers": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_site_config": {
    "columns": {
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "config": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "config_version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "site_id"
    ]
  },
  "m31_commerce_site_credentials": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "key_prefix": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "secret_hash": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "label": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'active'::text"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "last_used_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "revoked_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "credential_kind": {
        "kind": "text",
        "nullable": false,
        "default": "'order_sync'::text"
      },
      "scopes": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::text[]"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_commerce_sites": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_code": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "display_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_number_prefix": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'active'::text"
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_order_audit_events": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "action": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "actor_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "actor_email": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "idempotency_key": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "before_status": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "after_status": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "before_payment_status": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "after_payment_status": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "payload": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_order_idempotency_keys": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "action": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "idempotency_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'processing'::text"
      },
      "response": {
        "kind": "json",
        "nullable": true,
        "default": null
      },
      "error_message": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_categories": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "description": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "seo": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "parent_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_inventory_balances": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "unit_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "qty_on_hand": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "qty_reserved": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_inventory_units": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "variant_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "unit_type": {
        "kind": "text",
        "nullable": false,
        "default": "'sku'::text"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_newsletter_subscribers": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "email": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "locale": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "source": {
        "kind": "text",
        "nullable": false,
        "default": "'storefront'::text"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_order_discount_allocations": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "application_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_item_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "amount": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_order_discount_applications": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "rule_type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "rule_code": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "value_type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "rule_value": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "apply_sequence": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "discount_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_order_items": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "variant_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "option_label": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "sku": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "unit_price": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "quantity": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "line_total": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "taxable_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "tax_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "net_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "tax_rate": {
        "kind": "decimal",
        "nullable": false,
        "default": "7.00"
      },
      "tax_included": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_order_private": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "recipient_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "phone": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "email": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "address": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "buyer_type": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "tax_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "branch_code": {
        "kind": "text",
        "nullable": false,
        "default": "'00000'::text"
      },
      "tax_invoice_address": {
        "kind": "json",
        "nullable": true,
        "default": null
      },
      "lookup_password_hash": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "lookup_password_issued_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_orders": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_number": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "idempotency_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'pending_payment'::text"
      },
      "payment_status": {
        "kind": "text",
        "nullable": false,
        "default": "'pending'::text"
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "currency": {
        "kind": "text",
        "nullable": false,
        "default": "'THB'::text"
      },
      "subtotal": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "discount_total": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "shipping_total": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "tax_total": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "grand_total": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "stock_deducted_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "payment_confirmed_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "customer_note": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "payment_confirmed_by_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "payment_confirmed_by_email": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "customer_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_payment_config": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "promptpay_number": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "account_holder": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "bank_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "bank_account": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_active": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_payment_events": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "provider": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "provider_event_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "event_type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "amount": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "currency": {
        "kind": "text",
        "nullable": false,
        "default": "'THB'::text"
      },
      "payload": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_product_questions": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "body": {
        "kind": "text",
        "nullable": false,
        "default": "''::text"
      },
      "is_private": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "answer_body": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "answered_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "answered_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_product_reviews": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "verified_purchase": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "rating": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "body": {
        "kind": "text",
        "nullable": false,
        "default": "''::text"
      },
      "media": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "is_featured": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "moderation_state": {
        "kind": "text",
        "nullable": false,
        "default": "'pending'::text"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_product_variants": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "sku": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "option_label": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "price": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "is_default": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "compare_at_price": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "track_inventory": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "barcode": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "sale_active": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "is_active": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_products": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "category_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "kind": {
        "kind": "text",
        "nullable": false,
        "default": "'product'::text"
      },
      "name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "description": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "images": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "compare_at_price": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "track_inventory": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "promo_eligible": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "deleted_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_promotion_rules": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "rule_type": {
        "kind": "text",
        "nullable": false,
        "default": "'quantity_tier'::text"
      },
      "name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "min_qty": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "discount_pct": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "starts_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "ends_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_redirects": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "from_path": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "to_path": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_shipments": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "carrier": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "tracking_number": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'pending'::text"
      },
      "shipped_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "delivered_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "notes": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "metadata": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_site_products": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "is_listed": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_stock_moves": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "unit_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "operation_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "delta": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "qty_before": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "qty_after": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "move_type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "note": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_shop_vat_invoices": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "invoice_no": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "invoice_date": {
        "kind": "text",
        "nullable": false,
        "default": "CURRENT_DATE"
      },
      "buyer_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "buyer_address": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "buyer_tax_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "subtotal_before_vat": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "vat_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "total_amount": {
        "kind": "decimal",
        "nullable": false,
        "default": null
      },
      "currency": {
        "kind": "text",
        "nullable": false,
        "default": "'THB'::text"
      },
      "items": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'draft'::text"
      },
      "issued_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "issued_by_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "printed_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()"
      },
      "voided_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "voided_by_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_board_groups": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "group_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_boards": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "skin": {
        "kind": "text",
        "nullable": false,
        "default": "'board_list_01'::text"
      },
      "name": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "categories": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "use_comments": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "use_attachments": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "read_level": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "write_level": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "comment_level": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "banner_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "banner_alt": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "secret_mode": {
        "kind": "text",
        "nullable": false,
        "default": "'off'::text"
      },
      "list_page_size": {
        "kind": "integer",
        "nullable": false,
        "default": "20"
      },
      "show_view_count": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "show_author": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "use_search": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "attachment_max_bytes": {
        "kind": "integer",
        "nullable": false,
        "default": "10485760"
      },
      "attachment_max_count": {
        "kind": "integer",
        "nullable": false,
        "default": "5"
      },
      "use_rich_editor": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "extra_fields": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "group_key": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "kind": {
        "kind": "text",
        "nullable": false,
        "default": "'notice'::text"
      },
      "view_modes": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "default_view_mode": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "features": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "skin_settings": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "site_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_code_sequences": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "seq_kind": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "next_value": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_comments": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "post_id": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "parent_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "body": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "author_member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "author_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_staff_reply": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "password_hash": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_deleted": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "deleted_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_config": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "config": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_hosts": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "hostname": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "is_primary": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "is_active": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "site_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_member_consents": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "member_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "consent_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "granted": {
        "kind": "boolean",
        "nullable": false,
        "default": null
      },
      "consent_version": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "text_hash": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "ip_address": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "user_agent": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_member_level_defs": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "level": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "label": {
        "kind": "json",
        "nullable": false,
        "default": "'{\"en\": \"\", \"ko\": \"\", \"th\": \"\"}'::jsonb"
      },
      "discount_pct": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "earn_rate_pct": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "free_shipping_min": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "promote_min_spend": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "promote_min_points": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_member_level_history": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "from_level": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "to_level": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "reason": {
        "kind": "text",
        "nullable": false,
        "default": "''::text"
      },
      "changed_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_member_points": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "order_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "order_number": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "points": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "description": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_members": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "level": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "is_staff": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "'active'::text"
      },
      "display_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "is_owner": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "privacy_consent": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "privacy_consent_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "marketing_consent": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "member_code": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "gender": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "terms_consent": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "terms_consent_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_menus": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "page_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "route": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "parent_key": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "kind": {
        "kind": "text",
        "nullable": false,
        "default": "'content'::m31_site_menu_kind"
      },
      "menu_label": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "page_title": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "meta_description": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "sections": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "external_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "board_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "external_new_tab": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "hero_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "hero_alt": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "board_group_key": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_pages": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "page_title": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "meta_description": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "menu_label": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "blocks": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "show_in_nav": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "og_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "page_settings": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "site_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_post_material_lines": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "post_id": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "product_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "variant_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "quantity": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "label": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_posts": {
    "columns": {
      "id": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "board_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "category": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "title": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "body": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "skin_data": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "is_pinned": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "is_secret": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "password_hash": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "author_member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "author_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "author_email": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "view_count": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "attachments": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "is_sample": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "is_deleted": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "deleted_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "deleted_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "extra_values": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "extra_values_private": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "slug": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "meta_description": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "og_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "starts_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "ends_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_all_day": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "color_tag": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_saved_theme_templates": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "label": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "draft_snapshot": {
        "kind": "json",
        "nullable": false,
        "default": null
      },
      "source_theme_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "archived_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_secret_post_audit": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "post_id": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "actor_user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "action": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "meta": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_staff_grants": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "actor_user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "target_user_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "target_email": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "action": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_theme_versions": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "theme_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "number": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "snapshot": {
        "kind": "json",
        "nullable": false,
        "default": null
      },
      "note": {
        "kind": "text",
        "nullable": false,
        "default": "'publish'::text"
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_themes": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "site_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "draft_snapshot": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "draft_version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "published_version_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "updated_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "archived_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_widgets": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "type": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "name": {
        "kind": "text",
        "nullable": false,
        "default": "''::text"
      },
      "data": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "items": {
        "kind": "json",
        "nullable": false,
        "default": "'[]'::jsonb"
      },
      "is_published": {
        "kind": "boolean",
        "nullable": false,
        "default": "false"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "salon_event_config": {
    "columns": {
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "config": {
        "kind": "json",
        "nullable": false,
        "default": "'{}'::jsonb"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "config_version": {
        "kind": "integer",
        "nullable": false,
        "default": "1"
      },
      "draft_config": {
        "kind": "json",
        "nullable": true,
        "default": null
      },
      "draft_updated_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": []
  },
  "salon_event_config_revisions": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "config": {
        "kind": "json",
        "nullable": false,
        "default": null
      },
      "config_version": {
        "kind": "integer",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": []
  },
  "shop_coupons": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "code": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "description": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "discount_type": {
        "kind": "text",
        "nullable": false,
        "default": "'percent'::text"
      },
      "discount_value": {
        "kind": "decimal",
        "nullable": false,
        "default": "0"
      },
      "min_order_amount": {
        "kind": "decimal",
        "nullable": true,
        "default": "0"
      },
      "max_discount": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "usage_limit": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "usage_count": {
        "kind": "integer",
        "nullable": false,
        "default": "0"
      },
      "per_user_limit": {
        "kind": "integer",
        "nullable": true,
        "default": "1"
      },
      "starts_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "expires_at": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_active": {
        "kind": "boolean",
        "nullable": false,
        "default": "true"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()"
      },
      "program_kind": {
        "kind": "text",
        "nullable": false,
        "default": "'legacy'::text"
      }
    },
    "primaryKey": [
      "id"
    ]
  }
};
Object.assign(schema,analyticsSchema);
Object.assign(schema,additionalSchema);

// Original member contact profile; additive copy migration 0012.
for(const field of ["phone", "email_contact", "address_line1", "city", "province", "postal_code"])schema.m31_site_members.columns[field]={kind:"text",nullable:true,default:null};
