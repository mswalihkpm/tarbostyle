import fs from "fs";
import path from "path";
import { Category, OrderItem, OrderRecord, Product, ReviewRecord } from "./types";

interface LocalDemoData {
  categories: Category[];
  products: Product[];
  reviews: ReviewRecord[];
  orders: (OrderRecord & { items: OrderItem[]; history: Record<string, unknown>[] })[];
  coupons: {
    id: string;
    code: string;
    discount_type: "percentage" | "flat";
    discount_value: number;
    min_order_amount: number;
    is_active: boolean;
    used_count: number;
  }[];
}

const DEMO_FILE = path.join(process.cwd(), ".votex-local-demo.json");

function createInitialData(): LocalDemoData {
  const categories: Category[] = [
    { id: "cat-1", name: "T-Shirts", slug: "t-shirts", display_order: 1, is_visible: true, image_url: "/sequence/ezgif-frame-045.jpg" },
    { id: "cat-2", name: "Oversized T-Shirts", slug: "oversized-t-shirts", display_order: 2, is_visible: true, image_url: "/sequence/ezgif-frame-070.jpg" },
    { id: "cat-3", name: "Shirts", slug: "shirts", display_order: 3, is_visible: true, image_url: "/sequence/ezgif-frame-001.jpg" },
    { id: "cat-4", name: "Casual Shirts", slug: "casual-shirts", display_order: 4, is_visible: true, image_url: "/sequence/ezgif-frame-025.jpg" },
    { id: "cat-5", name: "Formal Shirts", slug: "formal-shirts", display_order: 5, is_visible: true, image_url: "/sequence/ezgif-frame-180.jpg" },
    { id: "cat-6", name: "Pants", slug: "pants", display_order: 6, is_visible: true, image_url: "/sequence/ezgif-frame-098.jpg" },
    { id: "cat-7", name: "Cargo Pants", slug: "cargo-pants", display_order: 7, is_visible: true, image_url: "/sequence/ezgif-frame-120.jpg" },
    { id: "cat-8", name: "Jeans", slug: "jeans", display_order: 8, is_visible: true, image_url: "/sequence/ezgif-frame-098.jpg" },
    { id: "cat-9", name: "Trousers", slug: "trousers", display_order: 9, is_visible: true, image_url: "/sequence/ezgif-frame-196.jpg" },
    { id: "cat-10", name: "Hoodies", slug: "hoodies", display_order: 10, is_visible: true, image_url: "/sequence/ezgif-frame-145.jpg" },
    { id: "cat-11", name: "Sweatshirts", slug: "sweatshirts", display_order: 11, is_visible: true, image_url: "/sequence/ezgif-frame-155.jpg" },
    { id: "cat-12", name: "Shorts", slug: "shorts", display_order: 12, is_visible: true, image_url: "/sequence/ezgif-frame-060.jpg" },
    { id: "cat-13", name: "Accessories", slug: "accessories", display_order: 13, is_visible: true, image_url: "/sequence/ezgif-frame-196.jpg" },
  ];

  const catMap = new Map(categories.map((c) => [c.id, c]));

  const products: Product[] = [
    {
      id: "prod-1",
      name: "Monochrome Heavyweight Oversized Tee",
      slug: "monochrome-heavyweight-oversized-tee-vtx001",
      sku: "VTX001",
      description: "280 GSM combed cotton oversized drop-shoulder t-shirt with reinforced ribbed collar.",
      category_id: "cat-2",
      category: catMap.get("cat-2"),
      original_price: 1299,
      discounted_price: 899,
      image_url: "/sequence/ezgif-frame-045.jpg",
      is_new_arrival: true,
      is_best_seller: true,
      is_featured: true,
      is_available: true,
      images: [
        { id: "img-1a", product_id: "prod-1", image_url: "/sequence/ezgif-frame-045.jpg", view_type: "front", sort_order: 0 },
        { id: "img-1b", product_id: "prod-1", image_url: "/sequence/ezgif-frame-050.jpg", view_type: "side", sort_order: 1 },
      ],
      variants: [
        { id: "var-1a", product_id: "prod-1", color_name: "Black", color_hex: "#141414", size: "M", sku: "VTX001-BLK-M", stock_quantity: 5, is_available: true },
        { id: "var-1b", product_id: "prod-1", color_name: "Black", color_hex: "#141414", size: "L", sku: "VTX001-BLK-L", stock_quantity: 8, is_available: true },
        { id: "var-1c", product_id: "prod-1", color_name: "Black", color_hex: "#141414", size: "XL", sku: "VTX001-BLK-XL", stock_quantity: 4, is_available: true },
        { id: "var-1d", product_id: "prod-1", color_name: "White", color_hex: "#F5F5F5", size: "M", sku: "VTX001-WHT-M", stock_quantity: 9, is_available: true },
      ],
    },
    {
      id: "prod-2",
      name: "Architectural Sandstone Tailored Blazer",
      slug: "architectural-sandstone-tailored-blazer-vtx002",
      sku: "VTX002",
      description: "Structured single-breasted blazer in breathable cotton-linen blend with clean minimalist lapels.",
      category_id: "cat-5",
      category: catMap.get("cat-5"),
      original_price: 4999,
      discounted_price: 3799,
      image_url: "/sequence/ezgif-frame-001.jpg",
      is_new_arrival: true,
      is_best_seller: false,
      is_featured: true,
      is_available: true,
      images: [
        { id: "img-2a", product_id: "prod-2", image_url: "/sequence/ezgif-frame-001.jpg", view_type: "front", sort_order: 0 },
        { id: "img-2b", product_id: "prod-2", image_url: "/sequence/ezgif-frame-010.jpg", view_type: "side", sort_order: 1 },
      ],
      variants: [
        { id: "var-2a", product_id: "prod-2", color_name: "Sandstone", color_hex: "#C5B9A5", size: "M", sku: "VTX002-SND-M", stock_quantity: 6, is_available: true },
        { id: "var-2b", product_id: "prod-2", color_name: "Sandstone", color_hex: "#C5B9A5", size: "L", sku: "VTX002-SND-L", stock_quantity: 4, is_available: true },
      ],
    },
    {
      id: "prod-3",
      name: "Midnight Moto Biker Jacket",
      slug: "midnight-moto-biker-jacket-vtx003",
      sku: "VTX003",
      description: "Full-grain matte black vegan leather moto jacket with brushed silver hardware.",
      category_id: "cat-10",
      category: catMap.get("cat-10"),
      original_price: 5499,
      discounted_price: 4299,
      image_url: "/sequence/ezgif-frame-098.jpg",
      is_new_arrival: true,
      is_best_seller: true,
      is_featured: true,
      is_available: true,
      images: [
        { id: "img-3a", product_id: "prod-3", image_url: "/sequence/ezgif-frame-098.jpg", view_type: "front", sort_order: 0 },
      ],
      variants: [
        { id: "var-3a", product_id: "prod-3", color_name: "Jet Black", color_hex: "#0A0A0A", size: "M", sku: "VTX003-BLK-M", stock_quantity: 5, is_available: true },
        { id: "var-3b", product_id: "prod-3", color_name: "Jet Black", color_hex: "#0A0A0A", size: "L", sku: "VTX003-BLK-L", stock_quantity: 3, is_available: true },
      ],
    },
    {
      id: "prod-4",
      name: "Forest Wool Tailored Suit Set",
      slug: "forest-wool-tailored-suit-set-vtx004",
      sku: "VTX004",
      description: "Deep pine-green tailored two-piece ensemble engineered for evening occasions.",
      category_id: "cat-9",
      category: catMap.get("cat-9"),
      original_price: 6499,
      discounted_price: 4999,
      image_url: "/sequence/ezgif-frame-196.jpg",
      is_new_arrival: true,
      is_best_seller: true,
      is_featured: true,
      is_available: true,
      images: [
        { id: "img-4a", product_id: "prod-4", image_url: "/sequence/ezgif-frame-196.jpg", view_type: "front", sort_order: 0 },
      ],
      variants: [
        { id: "var-4a", product_id: "prod-4", color_name: "Forest Green", color_hex: "#1E3A34", size: "M", sku: "VTX004-GRN-M", stock_quantity: 4, is_available: true },
        { id: "var-4b", product_id: "prod-4", color_name: "Forest Green", color_hex: "#1E3A34", size: "L", sku: "VTX004-GRN-L", stock_quantity: 7, is_available: true },
      ],
    },
    {
      id: "prod-5",
      name: "Tactical Utility Cargo Pants",
      slug: "tactical-utility-cargo-pants-vtx005",
      sku: "VTX005",
      description: "Relaxed-tapered ripstop cotton cargo trousers with concealed gusset pockets.",
      category_id: "cat-7",
      category: catMap.get("cat-7"),
      original_price: 2199,
      discounted_price: 1599,
      image_url: "/sequence/ezgif-frame-120.jpg",
      is_new_arrival: true,
      is_best_seller: true,
      is_featured: true,
      is_available: true,
      images: [
        { id: "img-5a", product_id: "prod-5", image_url: "/sequence/ezgif-frame-120.jpg", view_type: "front", sort_order: 0 },
      ],
      variants: [
        { id: "var-5a", product_id: "prod-5", color_name: "Charcoal", color_hex: "#262626", size: "30", sku: "VTX005-CHR-30", stock_quantity: 10, is_available: true },
        { id: "var-5b", product_id: "prod-5", color_name: "Charcoal", color_hex: "#262626", size: "32", sku: "VTX005-CHR-32", stock_quantity: 12, is_available: true },
        { id: "var-5c", product_id: "prod-5", color_name: "Olive", color_hex: "#4A5240", size: "32", sku: "VTX005-OLV-32", stock_quantity: 0, is_available: true },
      ],
    },
  ];

  const reviews: ReviewRecord[] = [
    {
      id: "rev-1",
      product_id: "prod-1",
      customer_name: "Arjun Menon",
      rating: 5,
      comment: "The 280 GSM fabric feels genuinely luxury. Fit is spot-on for Kerala weather.",
      is_approved: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "rev-2",
      product_id: "prod-3",
      customer_name: "Muhammed Suhail",
      rating: 5,
      comment: "Ordered via WhatsApp COD to Kozhikode. Arrived in 2 days, stitching is super clean.",
      is_approved: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "rev-3",
      product_id: "prod-5",
      customer_name: "Rahul Nair",
      rating: 4,
      comment: "Great cargo silhouette and very comfortable waist fit.",
      is_approved: true,
      created_at: new Date().toISOString(),
    },
  ];

  return {
    categories,
    products,
    reviews,
    orders: [],
    coupons: [
      {
        id: "cp-1",
        code: "VOTEX10",
        discount_type: "percentage",
        discount_value: 10,
        min_order_amount: 999,
        is_active: true,
        used_count: 0,
      },
    ],
  };
}

export function readLocalDemoStore(): LocalDemoData {
  try {
    if (fs.existsSync(DEMO_FILE)) {
      const raw = fs.readFileSync(DEMO_FILE, "utf-8");
      return JSON.parse(raw) as LocalDemoData;
    }
  } catch {
    // recreate if unreadable
  }
  const initial = createInitialData();
  writeLocalDemoStore(initial);
  return initial;
}

export function writeLocalDemoStore(data: LocalDemoData): void {
  try {
    fs.writeFileSync(DEMO_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // ignore write errors
  }
}
