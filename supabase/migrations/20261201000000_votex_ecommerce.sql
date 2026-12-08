-- THE VOTEX MEN — Additive E-Commerce Schema & Atomic Stock RPCs
-- Preserves all existing tables and records.

-- 1. Extend categories
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_visible boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug) WHERE slug IS NOT NULL;

-- Seed initial 13 menswear categories if not present
INSERT INTO public.categories (name, slug, display_order, is_visible)
VALUES
  ('T-Shirts', 't-shirts', 1, true),
  ('Oversized T-Shirts', 'oversized-t-shirts', 2, true),
  ('Shirts', 'shirts', 3, true),
  ('Casual Shirts', 'casual-shirts', 4, true),
  ('Formal Shirts', 'formal-shirts', 5, true),
  ('Pants', 'pants', 6, true),
  ('Cargo Pants', 'cargo-pants', 7, true),
  ('Jeans', 'jeans', 8, true),
  ('Trousers', 'trousers', 9, true),
  ('Hoodies', 'hoodies', 10, true),
  ('Sweatshirts', 'sweatshirts', 11, true),
  ('Shorts', 'shorts', 12, true),
  ('Accessories', 'accessories', 13, true)
ON CONFLICT (slug) DO NOTHING;

-- 2. Extend products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS original_price numeric(10,2),
  ADD COLUMN IF NOT EXISTS discounted_price numeric(10,2),
  ADD COLUMN IF NOT EXISTS video_url text,
  ADD COLUMN IF NOT EXISTS is_new_arrival boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_best_seller boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug) WHERE slug IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku ON public.products (sku) WHERE sku IS NOT NULL;

-- 3. Product Images (multi-view gallery: front, back, side, additional)
CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  view_type text NOT NULL DEFAULT 'front' CHECK (view_type IN ('front', 'back', 'side', 'additional')),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images (product_id, sort_order);

-- 4. Product Variants (Size + Colour + Stock >= 0)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  color_name text NOT NULL,
  color_hex text NOT NULL DEFAULT '#141414',
  size text NOT NULL,
  sku text,
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  price_override numeric(10,2),
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, color_name, size)
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants (product_id);

-- 5. Extend coupons
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS offer_title text,
  ADD COLUMN IF NOT EXISTS discount_type text NOT NULL DEFAULT 'percentage',
  ADD COLUMN IF NOT EXISTS discount_value numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS min_order_amount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_uses integer,
  ADD COLUMN IF NOT EXISTS used_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- 6. Extend orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_code text,
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_mobile text,
  ADD COLUMN IF NOT EXISTS alt_mobile text,
  ADD COLUMN IF NOT EXISTS house_name text,
  ADD COLUMN IF NOT EXISTS street text,
  ADD COLUMN IF NOT EXISTS district text,
  ADD COLUMN IF NOT EXISTS state text DEFAULT 'Kerala',
  ADD COLUMN IF NOT EXISTS pin_code text,
  ADD COLUMN IF NOT EXISTS delivery_instructions text,
  ADD COLUMN IF NOT EXISTS delivery_method text NOT NULL DEFAULT 'home_delivery',
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'COD',
  ADD COLUMN IF NOT EXISTS subtotal numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_charge numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_amount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coupon_code text,
  ADD COLUMN IF NOT EXISTS stock_deducted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS whatsapp_clicked boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_code ON public.orders (order_code) WHERE order_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_mobile ON public.orders (customer_mobile);

-- 7. Extend order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS product_name text,
  ADD COLUMN IF NOT EXISTS product_sku text,
  ADD COLUMN IF NOT EXISTS color_name text,
  ADD COLUMN IF NOT EXISTS size text,
  ADD COLUMN IF NOT EXISTS unit_price numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cancelled_quantity integer NOT NULL DEFAULT 0;

-- 8. Order Status History
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status text,
  new_status text NOT NULL,
  changed_by text NOT NULL DEFAULT 'system',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history (order_id, created_at);

-- 9. Cancellation Requests
CREATE TABLE IF NOT EXISTS public.cancellation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_code text NOT NULL,
  customer_name text NOT NULL,
  customer_mobile text NOT NULL,
  reason text NOT NULL,
  items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  stock_restored boolean NOT NULL DEFAULT false,
  reviewed_by text,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_cancellation_requests_order ON public.cancellation_requests (order_id);

-- 10. Coupon Usage
CREATE TABLE IF NOT EXISTS public.coupon_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  order_code text,
  used_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Extend reviews & add review_images
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_code text,
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.review_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Website Settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.website_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'THE VOTEX MEN',
  brand_description text NOT NULL DEFAULT 'Architectural menswear crafted in monochrome. Engineered for the modern man across Kerala and beyond.',
  whatsapp_number text NOT NULL DEFAULT '',
  instagram_url text NOT NULL DEFAULT 'https://instagram.com',
  store_address text NOT NULL DEFAULT 'THE VOTEX MEN Flagship Studio, MG Road, Kochi, Kerala 682016',
  google_maps_url text NOT NULL DEFAULT 'https://maps.google.com',
  opening_hours text NOT NULL DEFAULT 'Mon – Sun: 10:00 AM – 9:00 PM',
  fixed_delivery_charge numeric(10,2) NOT NULL DEFAULT 60,
  district_delivery_charges jsonb NOT NULL DEFAULT '{}'::jsonb,
  free_delivery_enabled boolean NOT NULL DEFAULT true,
  free_delivery_threshold numeric(10,2) NOT NULL DEFAULT 1999,
  store_pickup_info text NOT NULL DEFAULT 'Ready within 4 hours after WhatsApp order confirmation. Bring your Order ID at pickup.',
  promo_banners jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.website_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 13. Admin Accounts & Permissions
CREATE TABLE IF NOT EXISTS public.admin_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  is_main_admin boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.admin_accounts(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  UNIQUE (admin_id, permission_key)
);

-- 14. Admin-Only Notifications
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  reference_id text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_unread ON public.admin_notifications (is_read, created_at DESC);

-- 15. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES public.admin_accounts(id) ON DELETE SET NULL,
  admin_username text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 16. Sequence for Order Codes (VTX-2026-000001)
CREATE SEQUENCE IF NOT EXISTS public.votex_order_seq START 1;

-- 17. Atomic RPC: Confirm Order & Deduct Variant Stock
CREATE OR REPLACE FUNCTION public.confirm_order_and_deduct_stock(
  p_order_id uuid,
  p_admin_username text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order record;
  v_item record;
  v_variant record;
  v_net_qty integer;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order not found');
  END IF;

  IF v_order.stock_deducted THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order stock has already been deducted');
  END IF;

  IF v_order.status IN ('CANCELLED', 'REJECTED') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cannot confirm a cancelled or rejected order');
  END IF;

  -- First pass: validate all variant stocks with row locks
  FOR v_item IN
    SELECT * FROM public.order_items WHERE order_id = p_order_id
  LOOP
    v_net_qty := GREATEST(0, v_item.quantity - COALESCE(v_item.cancelled_quantity, 0));
    IF v_net_qty > 0 AND v_item.variant_id IS NOT NULL THEN
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = v_item.variant_id
      FOR UPDATE;

      IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Variant not found for ' || COALESCE(v_item.product_name, 'item'));
      END IF;

      IF v_variant.stock_quantity < v_net_qty THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', 'Insufficient stock for ' || COALESCE(v_item.product_name, 'item') || ' (' || v_variant.color_name || ' / ' || v_variant.size || '). Available: ' || v_variant.stock_quantity || ', Required: ' || v_net_qty
        );
      END IF;
    END IF;
  END LOOP;

  -- Second pass: deduct stock atomically
  FOR v_item IN
    SELECT * FROM public.order_items WHERE order_id = p_order_id
  LOOP
    v_net_qty := GREATEST(0, v_item.quantity - COALESCE(v_item.cancelled_quantity, 0));
    IF v_net_qty > 0 AND v_item.variant_id IS NOT NULL THEN
      UPDATE public.product_variants
      SET stock_quantity = stock_quantity - v_net_qty,
          updated_at = now()
      WHERE id = v_item.variant_id;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET stock_deducted = true,
      status = 'ORDER CONFIRMED'
  WHERE id = p_order_id;

  INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, note)
  VALUES (p_order_id, v_order.status, 'ORDER CONFIRMED', p_admin_username, 'Order confirmed and variant stock deducted atomically');

  INSERT INTO public.audit_logs (admin_username, action, entity_type, entity_id, details)
  VALUES (p_admin_username, 'CONFIRM_ORDER', 'order', p_order_id::text, jsonb_build_object('order_code', v_order.order_code));

  RETURN jsonb_build_object('ok', true, 'status', 'ORDER CONFIRMED');
END;
$$;

-- 18. Atomic RPC: Approve Cancellation & Restore Stock Exactly Once
CREATE OR REPLACE FUNCTION public.approve_cancellation_and_restore_stock(
  p_request_id uuid,
  p_admin_username text,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_req record;
  v_order record;
  v_elem jsonb;
  v_item record;
  v_cancel_qty integer;
  v_remaining integer;
BEGIN
  SELECT * INTO v_req FROM public.cancellation_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cancellation request not found');
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cancellation request already processed');
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = v_req.order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order not found');
  END IF;

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_req.items_json)
  LOOP
    SELECT * INTO v_item
    FROM public.order_items
    WHERE id = (v_elem->>'order_item_id')::uuid AND order_id = v_req.order_id
    FOR UPDATE;

    IF FOUND THEN
      v_cancel_qty := LEAST(
        GREATEST(0, (v_elem->>'quantity')::integer),
        GREATEST(0, v_item.quantity - COALESCE(v_item.cancelled_quantity, 0))
      );

      IF v_cancel_qty > 0 THEN
        UPDATE public.order_items
        SET cancelled_quantity = COALESCE(cancelled_quantity, 0) + v_cancel_qty
        WHERE id = v_item.id;

        IF v_order.stock_deducted AND NOT v_req.stock_restored AND v_item.variant_id IS NOT NULL THEN
          UPDATE public.product_variants
          SET stock_quantity = stock_quantity + v_cancel_qty,
              updated_at = now()
          WHERE id = v_item.variant_id;
        END IF;
      END IF;
    END IF;
  END LOOP;

  SELECT COALESCE(SUM(GREATEST(0, quantity - COALESCE(cancelled_quantity, 0))), 0)
  INTO v_remaining
  FROM public.order_items
  WHERE order_id = v_req.order_id;

  UPDATE public.cancellation_requests
  SET status = 'approved',
      stock_restored = v_order.stock_deducted,
      reviewed_by = p_admin_username,
      review_note = p_note,
      reviewed_at = now()
  WHERE id = p_request_id;

  IF v_remaining = 0 THEN
    UPDATE public.orders SET status = 'CANCELLED' WHERE id = v_req.order_id;
    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, note)
    VALUES (v_req.order_id, v_order.status, 'CANCELLED', p_admin_username, 'Full cancellation approved: ' || COALESCE(p_note, ''));
  ELSE
    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, note)
    VALUES (v_req.order_id, v_order.status, v_order.status, p_admin_username, 'Partial cancellation approved: ' || COALESCE(p_note, ''));
  END IF;

  INSERT INTO public.audit_logs (admin_username, action, entity_type, entity_id, details)
  VALUES (p_admin_username, 'APPROVE_CANCELLATION', 'cancellation_request', p_request_id::text, jsonb_build_object('order_code', v_req.order_code, 'stock_restored', v_order.stock_deducted));

  RETURN jsonb_build_object('ok', true, 'remaining_items', v_remaining);
END;
$$;
