export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order: number;
  is_visible: boolean;
  created_at?: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  view_type: "front" | "back" | "side" | "additional";
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  size: string;
  sku?: string | null;
  stock_quantity: number;
  price_override?: number | null;
  is_available: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description?: string | null;
  category_id?: string | null;
  category?: Category | null;
  original_price: number;
  discounted_price: number;
  price?: number;
  image_url?: string | null;
  video_url?: string | null;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_featured: boolean;
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  price: number;
  originalPrice: number;
  quantity: number;
  imageUrl: string;
  maxStock: number;
}

export interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  originalPrice: number;
  discountedPrice: number;
  imageUrl: string;
}

export interface PublicSettings {
  store_name: string;
  brand_description: string;
  instagram_url: string;
  store_address: string;
  google_maps_url: string;
  opening_hours: string;
  fixed_delivery_charge: number;
  district_delivery_charges: Record<string, number>;
  free_delivery_enabled: boolean;
  free_delivery_threshold: number;
  store_pickup_info: string;
  promo_banners: {
    id: string;
    title: string;
    subtitle: string;
    badge?: string;
    link?: string;
    active: boolean;
  }[];
  has_whatsapp: boolean;
}

export type OrderStatus =
  | "PENDING WHATSAPP CONFIRMATION"
  | "ORDER CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "OUT FOR DELIVERY"
  | "DELIVERED"
  | "CANCELLATION REQUESTED"
  | "CANCELLED"
  | "REJECTED";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string | null;
  variant_id?: string | null;
  product_name: string;
  product_sku?: string | null;
  color_name?: string | null;
  size?: string | null;
  quantity: number;
  unit_price: number;
  cancelled_quantity: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  customer_mobile: string;
  alt_mobile?: string | null;
  house_name?: string | null;
  street?: string | null;
  district?: string | null;
  state?: string | null;
  pin_code?: string | null;
  delivery_instructions?: string | null;
  delivery_method: "home_delivery" | "store_pickup";
  payment_method: string;
  subtotal: number;
  discount_amount: number;
  delivery_charge: number;
  total_amount: number;
  coupon_code?: string | null;
  stock_deducted: boolean;
  whatsapp_clicked: boolean;
  status: OrderStatus;
  created_at: string;
  items?: OrderItem[];
}

export interface ReviewRecord {
  id: string;
  product_id: string;
  order_id?: string | null;
  order_code?: string | null;
  customer_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
  images?: { id: string; image_url: string }[];
}

export type AdminPermissionKey =
  | "products"
  | "categories"
  | "stock"
  | "orders"
  | "customers"
  | "reviews"
  | "coupons"
  | "content"
  | "reports"
  | "backups";

export interface AdminSessionUser {
  id: string;
  username: string;
  fullName: string;
  isMainAdmin: boolean;
  permissions: AdminPermissionKey[];
}
