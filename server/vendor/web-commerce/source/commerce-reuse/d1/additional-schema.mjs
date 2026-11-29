export const additionalSchema = {
  "company_settings": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "company_code": {
        "kind": "text",
        "nullable": true,
        "default": ""
      },
      "company_name": {
        "kind": "text",
        "nullable": true,
        "default": ""
      },
      "email": {
        "kind": "text",
        "nullable": true,
        "default": ""
      },
      "updated_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()",
        "semantic": "timestamp"
      },
      "company_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_live_channels": {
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
      "influencer_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "channel_slug": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_official": {
        "kind": "boolean",
        "nullable": false,
        "default": false
      },
      "provider": {
        "kind": "text",
        "nullable": false,
        "default": "youtube"
      },
      "cloudflare_live_input_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "is_enabled": {
        "kind": "boolean",
        "nullable": false,
        "default": true
      },
      "display_name": {
        "kind": "text",
        "nullable": false,
        "default": ""
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "campaign_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "commission_plan_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_live_products": {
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
      "live_id": {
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
        "nullable": true,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": 0
      },
      "is_visible": {
        "kind": "boolean",
        "nullable": false,
        "default": true
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_live_seller_sales": {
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
      "live_session_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "live_channel_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "seller_member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "influencer_member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "influencer_partner_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "seller_member_no": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "influencer_member_no": {
        "kind": "text",
        "nullable": true,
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
      "product_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "product_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "quantity": {
        "kind": "decimal",
        "nullable": false,
        "default": 1
      },
      "unit_price": {
        "kind": "decimal",
        "nullable": false,
        "default": 0
      },
      "line_total": {
        "kind": "decimal",
        "nullable": false,
        "default": 0
      },
      "currency": {
        "kind": "text",
        "nullable": false,
        "default": "THB"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_live_sessions": {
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
      "youtube_video_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "draft"
      },
      "title": {
        "kind": "text",
        "nullable": false,
        "default": ""
      },
      "starts_at": {
        "kind": "text",
        "nullable": true,
        "default": null,
        "semantic": "timestamp"
      },
      "ends_at": {
        "kind": "text",
        "nullable": true,
        "default": null,
        "semantic": "timestamp"
      },
      "highlight_product_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "highlight_variant_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "require_login_for_chat": {
        "kind": "boolean",
        "nullable": false,
        "default": false
      },
      "require_login_for_buy": {
        "kind": "boolean",
        "nullable": false,
        "default": false
      },
      "created_by": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "playback_mode": {
        "kind": "text",
        "nullable": false,
        "default": "youtube"
      },
      "cloudflare_live_input_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "cloudflare_playback_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "primary_playback_provider": {
        "kind": "text",
        "nullable": false,
        "default": "youtube"
      },
      "fallback_playback_provider": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "prefer_low_latency": {
        "kind": "boolean",
        "nullable": false,
        "default": false
      },
      "aspect_ratio": {
        "kind": "text",
        "nullable": false,
        "default": "16:9"
      },
      "live_channel_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "influencer_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "commission_percent": {
        "kind": "decimal",
        "nullable": true,
        "default": null
      },
      "session_number": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "share_title": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "share_description": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "share_og_image_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "facebook_video_href": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_admission_applications": {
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
      "applicant_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "applicant_contact": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "program_label": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "member_level": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "submitted"
      },
      "payload": {
        "kind": "json",
        "nullable": false,
        "default": "{}"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_attendance_checkins": {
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
      "member_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "checkin_date": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "points_awarded": {
        "kind": "integer",
        "nullable": false,
        "default": 0
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "confirmed"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_calendar_events": {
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
      "title": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "starts_at": {
        "kind": "text",
        "nullable": false,
        "default": null,
        "semantic": "timestamp"
      },
      "ends_at": {
        "kind": "text",
        "nullable": true,
        "default": null,
        "semantic": "timestamp"
      },
      "location": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "published"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "description": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_consult_tickets": {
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
      "subject": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "message": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_name": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "guest_contact": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "open"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_group_memberships": {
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
      "group_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "member_id": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "display_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "guest_contact": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "pending"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_map_locations": {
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
      "label": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "embed_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": 0
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "published"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "address": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "phone": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "hours": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "latitude": {
        "kind": "real",
        "nullable": true,
        "default": null
      },
      "longitude": {
        "kind": "real",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_modules": {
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
      "module_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "enabled": {
        "kind": "boolean",
        "nullable": false,
        "default": false
      },
      "config": {
        "kind": "json",
        "nullable": false,
        "default": "{}"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_pdf_files": {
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
      "title": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "file_url": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": 0
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "published"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_point_balance_views": {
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
      "member_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "user_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "viewed_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_poll_votes": {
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
      "poll_id": {
        "kind": "text",
        "nullable": false,
        "default": "default"
      },
      "option_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "voter_key": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "active"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_reservation_requests": {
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
      "guest_name": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "guest_contact": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "slot_label": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "notes": {
        "kind": "text",
        "nullable": true,
        "default": null
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "pending"
      },
      "payload": {
        "kind": "json",
        "nullable": false,
        "default": "{}"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "updated_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "m31_site_feature_video_items": {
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
      "title": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "embed_url": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "sort_order": {
        "kind": "integer",
        "nullable": false,
        "default": 0
      },
      "status": {
        "kind": "text",
        "nullable": false,
        "default": "published"
      },
      "created_at": {
        "kind": "text",
        "nullable": false,
        "default": "now()",
        "semantic": "timestamp"
      },
      "thumbnail_url": {
        "kind": "text",
        "nullable": true,
        "default": null
      }
    },
    "primaryKey": [
      "id"
    ]
  },
  "telegram_users": {
    "columns": {
      "id": {
        "kind": "text",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      "telegram_chat_id": {
        "kind": "integer",
        "nullable": true,
        "default": null
      },
      "company_id": {
        "kind": "text",
        "nullable": false,
        "default": null
      },
      "created_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()",
        "semantic": "timestamp"
      },
      "last_active_at": {
        "kind": "text",
        "nullable": true,
        "default": "now()",
        "semantic": "timestamp"
      }
    },
    "primaryKey": [
      "id"
    ]
  }
};
