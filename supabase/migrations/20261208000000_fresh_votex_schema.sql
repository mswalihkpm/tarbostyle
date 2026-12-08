-- ============================================================================
-- THE VOTEX MEN — Clean-Slate Database Reset & Complete E-Commerce Schema
-- Run this in Lovable Cloud -> Database -> SQL Editor
-- WARNING: This drops existing tables in public schema and recreates them fresh.
-- ============================================================================

-- 1. Drop old tables & sequence
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.admin_notifications CASCADE;
DROP TABLE IF EXISTS public.admin_permissions CASCADE;
DROP TABLE IF EXISTS public.admin_accounts CASCADE;
DROP TABLE IF EXISTS public.website_settings CASCADE;
DROP TABLE IF EXISTS public.review_images CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.coupon_usage CASCADE;
DROP TABLE IF EXISTS public.cancellation_requests CASCADE;
DROP TABLE IF EXISTS public.order_status_history CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.coupons CASCADE;
DROP TABLE IF EXISTS public.product_variants CASCADE;
DROP TABLE IF EXISTS public.product_images CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
DROP TABLE IF EXISTS public.wishlists CASCADE;
DROP TABLE IF EXISTS public.cart_items CASCADE;
DROP TABLE IF EXISTS public.addresses CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.advertisements CASCADE;
DROP TABLE IF EXISTS public.app_themes CASCADE;
DROP SEQUENCE IF EXISTS public.votex_order_seq CASCADE;

-- 2. Categories
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  display_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.categories (name, slug, display_order, is_visible) VALUES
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
  ('Accessories', 'accessories', 13, true);

-- 3. Products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sku text NOT NULL UNIQUE,
  description text,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  original_price numeric(10,2) NOT NULL DEFAULT 0,
  discounted_price numeric(10,2) NOT NULL DEFAULT 0,
  price numeric(10,2) NOT NULL DEFAULT 0,
  image_url text,
  video_url text,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_products_category ON public.products (category_id);

-- 4. Product Images
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  view_type text NOT NULL DEFAULT 'front' CHECK (view_type IN ('front', 'back', 'side', 'additional')),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_product_images_product ON public.product_images (product_id, sort_order);

-- 5. Product Variants
CREATE TABLE public.product_variants (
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
CREATE INDEX idx_product_variants_product ON public.product_variants (product_id);

-- 6. Coupons
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  offer_title text,
  discount_type text NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'flat')),
  discount_value numeric(10,2) NOT NULL DEFAULT 0,
  discount_percent numeric(10,2) NOT NULL DEFAULT 0,
  min_order_amount numeric(10,2) NOT NULL DEFAULT 0,
  max_uses integer,
  used_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  customer_mobile text NOT NULL,
  alt_mobile text,
  house_name text,
  street text,
  district text,
  state text DEFAULT 'Kerala',
  pin_code text,
  delivery_instructions text,
  delivery_method text NOT NULL DEFAULT 'home_delivery',
  payment_method text NOT NULL DEFAULT 'COD',
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  discount_amount numeric(10,2) NOT NULL DEFAULT 0,
  delivery_charge numeric(10,2) NOT NULL DEFAULT 0,
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  coupon_code text,
  stock_deducted boolean NOT NULL DEFAULT false,
  whatsapp_clicked boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'PENDING WHATSAPP CONFIRMATION',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_mobile ON public.orders (customer_mobile);

-- 8. Order Items
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_sku text,
  color_name text,
  size text,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  price numeric(10,2) NOT NULL DEFAULT 0,
  cancelled_quantity integer NOT NULL DEFAULT 0
);
CREATE INDEX idx_order_items_order ON public.order_items (order_id);

-- 9. Order Status History
CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status text,
  new_status text NOT NULL,
  changed_by text NOT NULL DEFAULT 'system',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_order_status_history_order ON public.order_status_history (order_id, created_at);

-- 10. Cancellation Requests
CREATE TABLE public.cancellation_requests (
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
CREATE INDEX idx_cancellation_requests_order ON public.cancellation_requests (order_id);

-- 11. Coupon Usage
CREATE TABLE public.coupon_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  order_code text,
  used_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Reviews & Review Images
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  order_code text,
  customer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.review_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Website Settings (singleton row id = 1)
CREATE TABLE public.website_settings (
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
INSERT INTO public.website_settings (id) VALUES (1);

-- 14. Admin Accounts & Permissions
CREATE TABLE public.admin_accounts (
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

CREATE TABLE public.admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.admin_accounts(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  UNIQUE (admin_id, permission_key)
);

-- 15. Admin Notifications & Audit Logs
CREATE TABLE public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  reference_id text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_notifications_unread ON public.admin_notifications (is_read, created_at DESC);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES public.admin_accounts(id) ON DELETE SET NULL,
  admin_username text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 16. Order Sequence
CREATE SEQUENCE public.votex_order_seq START 1;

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

  FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
    v_net_qty := GREATEST(0, v_item.quantity - COALESCE(v_item.cancelled_quantity, 0));
    IF v_net_qty > 0 AND v_item.variant_id IS NOT NULL THEN
      SELECT * INTO v_variant FROM public.product_variants WHERE id = v_item.variant_id FOR UPDATE;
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

  FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
    v_net_qty := GREATEST(0, v_item.quantity - COALESCE(v_item.cancelled_quantity, 0));
    IF v_net_qty > 0 AND v_item.variant_id IS NOT NULL THEN
      UPDATE public.product_variants
      SET stock_quantity = stock_quantity - v_net_qty, updated_at = now()
      WHERE id = v_item.variant_id;
    END IF;
  END LOOP;

  UPDATE public.orders SET stock_deducted = true, status = 'ORDER CONFIRMED' WHERE id = p_order_id;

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

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_req.items_json) LOOP
    SELECT * INTO v_item FROM public.order_items
    WHERE id = (v_elem->>'order_item_id')::uuid AND order_id = v_req.order_id FOR UPDATE;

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
          SET stock_quantity = stock_quantity + v_cancel_qty, updated_at = now()
          WHERE id = v_item.variant_id;
        END IF;
      END IF;
    END IF;
  END LOOP;

  SELECT COALESCE(SUM(GREATEST(0, quantity - COALESCE(cancelled_quantity, 0))), 0)
  INTO v_remaining FROM public.order_items WHERE order_id = v_req.order_id;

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

-- 19. Grants so Next.js server works with either service_role or Lovable publishable key
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
