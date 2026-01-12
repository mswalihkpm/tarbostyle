import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Shield, 
  Package, 
  FolderTree, 
  ShoppingBag, 
  Ticket,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  ArrowLeft,
  Image as ImageIcon
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Header from "@/components/Header";
import ImageUploader from "@/components/admin/ImageUploader";

interface Product {
  id: string;
  name: string;
  price: number;
  discount_percent: number | null;
  brand: string | null;
  stock: number | null;
  is_active: boolean | null;
  category_id: string | null;
  images: string[] | null;
  description: string | null;
  sizes: string[] | null;
  colors: string[] | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  sort_order: number | null;
}

interface Order {
  id: string;
  created_at: string;
  total: number;
  order_status: string | null;
  payment_status: string | null;
  payment_method: string;
}

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  is_active: boolean | null;
  min_order_value: number | null;
  max_discount: number | null;
}

const ADMIN_USERNAME = "naeem";
const ADMIN_PASSWORD = "123789";

const Admin = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState<"products" | "categories" | "orders" | "coupons">("products");
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddCoupon, setShowAddCoupon] = useState(false);

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: 0,
    discount_percent: 0,
    brand: "",
    stock: 0,
    category_id: "",
    images: [] as string[],
    description: "",
    sizes: "",
    colors: "",
  });

  const [newCategory, setNewCategory] = useState({
    name: "",
    slug: "",
    parent_id: "",
    sort_order: 0,
  });

  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount_type: "percentage",
    discount_value: 0,
    min_order_value: 0,
    max_discount: 0,
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      toast.success("Welcome, Admin!");
      fetchData();
    } else {
      toast.error("Invalid credentials");
    }
  };

  const fetchData = async () => {
    setLoading(true);
    
    const [productsRes, categoriesRes, ordersRes, couponsRes] = await Promise.all([
      supabase.from("products").select("id, name, price, discount_percent, brand, stock, is_active, category_id, images, description, sizes, colors").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("orders").select("id, created_at, total, order_status, payment_status, payment_method").order("created_at", { ascending: false }),
      supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    ]);

    if (productsRes.data) setProducts(productsRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (ordersRes.data) setOrders(ordersRes.data);
    if (couponsRes.data) setCoupons(couponsRes.data);
    
    setLoading(false);
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price) {
      toast.error("Name and price are required");
      return;
    }

    const sizesArray = newProduct.sizes ? newProduct.sizes.split(",").map(s => s.trim()).filter(Boolean) : [];
    const colorsArray = newProduct.colors ? newProduct.colors.split(",").map(c => c.trim()).filter(Boolean) : [];

    const { error } = await supabase.from("products").insert({
      name: newProduct.name,
      price: newProduct.price,
      discount_percent: newProduct.discount_percent || 0,
      brand: newProduct.brand || null,
      stock: newProduct.stock || 0,
      category_id: newProduct.category_id || null,
      is_active: true,
      images: newProduct.images,
      description: newProduct.description || null,
      sizes: sizesArray,
      colors: colorsArray,
    });

    if (error) {
      toast.error("Failed to add product");
      return;
    }

    toast.success("Product added");
    setShowAddProduct(false);
    setNewProduct({ name: "", price: 0, discount_percent: 0, brand: "", stock: 0, category_id: "", images: [], description: "", sizes: "", colors: "" });
    fetchData();
  };

  const handleUpdateProduct = async () => {
    if (!editingProduct) return;

    const { error } = await supabase
      .from("products")
      .update({
        name: editingProduct.name,
        price: editingProduct.price,
        discount_percent: editingProduct.discount_percent,
        brand: editingProduct.brand,
        stock: editingProduct.stock,
        is_active: editingProduct.is_active,
        category_id: editingProduct.category_id,
        images: editingProduct.images,
        description: editingProduct.description,
        sizes: editingProduct.sizes,
        colors: editingProduct.colors,
      })
      .eq("id", editingProduct.id);

    if (error) {
      toast.error("Failed to update product");
      return;
    }

    toast.success("Product updated");
    setEditingProduct(null);
    fetchData();
  };

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete product");
      return;
    }
    toast.success("Product deleted");
    fetchData();
  };

  const handleAddCategory = async () => {
    if (!newCategory.name || !newCategory.slug) {
      toast.error("Name and slug are required");
      return;
    }

    const { error } = await supabase.from("categories").insert({
      name: newCategory.name,
      slug: newCategory.slug,
      parent_id: newCategory.parent_id || null,
      sort_order: newCategory.sort_order || 0,
    });

    if (error) {
      toast.error("Failed to add category");
      return;
    }

    toast.success("Category added");
    setShowAddCategory(false);
    setNewCategory({ name: "", slug: "", parent_id: "", sort_order: 0 });
    fetchData();
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory) return;

    const { error } = await supabase
      .from("categories")
      .update({
        name: editingCategory.name,
        slug: editingCategory.slug,
        parent_id: editingCategory.parent_id,
        sort_order: editingCategory.sort_order,
      })
      .eq("id", editingCategory.id);

    if (error) {
      toast.error("Failed to update category");
      return;
    }

    toast.success("Category updated");
    setEditingCategory(null);
    fetchData();
  };

  const handleDeleteCategory = async (id: string) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete category");
      return;
    }
    toast.success("Category deleted");
    fetchData();
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ order_status: status })
      .eq("id", orderId);

    if (error) {
      toast.error("Failed to update order");
      return;
    }

    toast.success("Order status updated");
    fetchData();
  };

  const handleAddCoupon = async () => {
    if (!newCoupon.code || !newCoupon.discount_value) {
      toast.error("Code and discount value are required");
      return;
    }

    const { error } = await supabase.from("coupons").insert({
      code: newCoupon.code.toUpperCase(),
      discount_type: newCoupon.discount_type,
      discount_value: newCoupon.discount_value,
      min_order_value: newCoupon.min_order_value || 0,
      max_discount: newCoupon.max_discount || null,
      is_active: true,
    });

    if (error) {
      toast.error("Failed to add coupon");
      return;
    }

    toast.success("Coupon added");
    setShowAddCoupon(false);
    setNewCoupon({ code: "", discount_type: "percentage", discount_value: 0, min_order_value: 0, max_discount: 0 });
    fetchData();
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    const { error } = await supabase
      .from("coupons")
      .update({ is_active: !coupon.is_active })
      .eq("id", coupon.id);

    if (error) {
      toast.error("Failed to update coupon");
      return;
    }

    toast.success(`Coupon ${coupon.is_active ? "deactivated" : "activated"}`);
    fetchData();
  };

  const handleDeleteCoupon = async (id: string) => {
    const { error } = await supabase.from("coupons").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete coupon");
      return;
    }
    toast.success("Coupon deleted");
    fetchData();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-card rounded-2xl border border-border p-8"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-display font-bold">Admin Login</h1>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter password"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 tarbo-gradient text-primary-foreground rounded-lg font-semibold"
            >
              Login
            </button>
          </form>

          <button
            onClick={() => navigate("/settings")}
            className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Settings
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            Admin Dashboard
          </h1>
          <button
            onClick={() => {
              setIsAuthenticated(false);
              navigate("/settings");
            }}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Sign Out
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { key: "products", label: "Products", icon: Package },
            { key: "categories", label: "Categories", icon: FolderTree },
            { key: "orders", label: "Orders", icon: ShoppingBag },
            { key: "coupons", label: "Coupons", icon: Ticket },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-secondary rounded-lg" />
            ))}
          </div>
        ) : (
          <>
            {/* Products Tab */}
            {activeTab === "products" && (
              <div className="space-y-4">
                <button
                  onClick={() => setShowAddProduct(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </button>

                {showAddProduct && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-card rounded-xl border border-border p-4 space-y-3"
                  >
                    <h3 className="font-semibold">Add New Product</h3>
                    
                    {/* Image Uploader */}
                    <ImageUploader
                      images={newProduct.images}
                      onImagesChange={(images) => setNewProduct({ ...newProduct, images })}
                    />
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Product Name *"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="number"
                        placeholder="Price *"
                        value={newProduct.price || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="number"
                        placeholder="Discount %"
                        value={newProduct.discount_percent || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, discount_percent: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="text"
                        placeholder="Brand"
                        value={newProduct.brand}
                        onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={newProduct.stock || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <select
                        value={newProduct.category_id}
                        onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      >
                        <option value="">Select Category</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Sizes (comma separated, e.g., S, M, L, XL)"
                        value={newProduct.sizes}
                        onChange={(e) => setNewProduct({ ...newProduct, sizes: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="text"
                        placeholder="Colors (comma separated, e.g., Red, Blue, Black)"
                        value={newProduct.colors}
                        onChange={(e) => setNewProduct({ ...newProduct, colors: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                    </div>
                    <textarea
                      placeholder="Product Description"
                      value={newProduct.description}
                      onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary rounded-lg border border-border min-h-[80px]"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleAddProduct} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                        <Save className="h-4 w-4 inline mr-1" />
                        Save
                      </button>
                      <button onClick={() => setShowAddProduct(false)} className="px-4 py-2 border border-border rounded-lg">
                        <X className="h-4 w-4 inline mr-1" />
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-secondary">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium">Image</th>
                          <th className="text-left p-3 text-sm font-medium">Name</th>
                          <th className="text-left p-3 text-sm font-medium">Price</th>
                          <th className="text-left p-3 text-sm font-medium">Discount</th>
                          <th className="text-left p-3 text-sm font-medium">Stock</th>
                          <th className="text-left p-3 text-sm font-medium">Status</th>
                          <th className="text-left p-3 text-sm font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product) => (
                          <tr key={product.id} className="border-t border-border">
                            <td className="p-3">
                              {product.images && product.images.length > 0 ? (
                                <img 
                                  src={product.images[0]} 
                                  alt={product.name}
                                  className="w-10 h-10 object-cover rounded"
                                />
                              ) : (
                                <div className="w-10 h-10 bg-secondary rounded flex items-center justify-center">
                                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-sm">{product.name}</td>
                            <td className="p-3 text-sm">₹{product.price}</td>
                            <td className="p-3 text-sm">{product.discount_percent || 0}%</td>
                            <td className="p-3 text-sm">{product.stock || 0}</td>
                            <td className="p-3 text-sm">
                              <span className={`px-2 py-1 rounded text-xs ${product.is_active ? "bg-green-500/20 text-green-600" : "bg-red-500/20 text-red-600"}`}>
                                {product.is_active ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="p-3 text-sm">
                              <div className="flex gap-2">
                                <button onClick={() => setEditingProduct(product)} className="p-1 hover:bg-secondary rounded">
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDeleteProduct(product.id)} className="p-1 hover:bg-destructive/20 rounded text-destructive">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Categories Tab */}
            {activeTab === "categories" && (
              <div className="space-y-4">
                <button
                  onClick={() => setShowAddCategory(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium"
                >
                  <Plus className="h-4 w-4" />
                  Add Category
                </button>

                {showAddCategory && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-card rounded-xl border border-border p-4 space-y-3"
                  >
                    <h3 className="font-semibold">Add New Category</h3>
                    <div className="grid md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Category Name *"
                        value={newCategory.name}
                        onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="text"
                        placeholder="Slug (e.g., mens-fashion) *"
                        value={newCategory.slug}
                        onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <select
                        value={newCategory.parent_id}
                        onChange={(e) => setNewCategory({ ...newCategory, parent_id: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      >
                        <option value="">No Parent (Top Level)</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        placeholder="Sort Order"
                        value={newCategory.sort_order || ""}
                        onChange={(e) => setNewCategory({ ...newCategory, sort_order: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleAddCategory} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                        <Save className="h-4 w-4 inline mr-1" />
                        Save
                      </button>
                      <button onClick={() => setShowAddCategory(false)} className="px-4 py-2 border border-border rounded-lg">
                        <X className="h-4 w-4 inline mr-1" />
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-secondary">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium">Name</th>
                          <th className="text-left p-3 text-sm font-medium">Slug</th>
                          <th className="text-left p-3 text-sm font-medium">Sort Order</th>
                          <th className="text-left p-3 text-sm font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map((category) => (
                          <tr key={category.id} className="border-t border-border">
                            <td className="p-3 text-sm">{category.name}</td>
                            <td className="p-3 text-sm text-muted-foreground">{category.slug}</td>
                            <td className="p-3 text-sm">{category.sort_order}</td>
                            <td className="p-3 text-sm">
                              <div className="flex gap-2">
                                <button onClick={() => setEditingCategory(category)} className="p-1 hover:bg-secondary rounded">
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDeleteCategory(category.id)} className="p-1 hover:bg-destructive/20 rounded text-destructive">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === "orders" && (
              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-secondary">
                      <tr>
                        <th className="text-left p-3 text-sm font-medium">Order ID</th>
                        <th className="text-left p-3 text-sm font-medium">Date</th>
                        <th className="text-left p-3 text-sm font-medium">Total</th>
                        <th className="text-left p-3 text-sm font-medium">Payment</th>
                        <th className="text-left p-3 text-sm font-medium">Status</th>
                        <th className="text-left p-3 text-sm font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id} className="border-t border-border">
                          <td className="p-3 text-sm font-mono">{order.id.slice(0, 8)}...</td>
                          <td className="p-3 text-sm">{new Date(order.created_at).toLocaleDateString()}</td>
                          <td className="p-3 text-sm font-medium">₹{Math.round(Number(order.total))}</td>
                          <td className="p-3 text-sm capitalize">{order.payment_method}</td>
                          <td className="p-3 text-sm">
                            <span className={`px-2 py-1 rounded text-xs capitalize ${
                              order.order_status === "delivered" ? "bg-green-500/20 text-green-600" :
                              order.order_status === "shipped" ? "bg-blue-500/20 text-blue-600" :
                              order.order_status === "cancelled" ? "bg-red-500/20 text-red-600" :
                              "bg-yellow-500/20 text-yellow-600"
                            }`}>
                              {order.order_status || "placed"}
                            </span>
                          </td>
                          <td className="p-3 text-sm">
                            <select
                              value={order.order_status || "placed"}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                              className="px-2 py-1 bg-secondary rounded border border-border text-xs"
                            >
                              <option value="placed">Placed</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Coupons Tab */}
            {activeTab === "coupons" && (
              <div className="space-y-4">
                <button
                  onClick={() => setShowAddCoupon(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium"
                >
                  <Plus className="h-4 w-4" />
                  Add Coupon
                </button>

                {showAddCoupon && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-card rounded-xl border border-border p-4 space-y-3"
                  >
                    <h3 className="font-semibold">Add New Coupon</h3>
                    <div className="grid md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Coupon Code *"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border uppercase"
                      />
                      <select
                        value={newCoupon.discount_type}
                        onChange={(e) => setNewCoupon({ ...newCoupon, discount_type: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      >
                        <option value="percentage">Percentage</option>
                        <option value="fixed">Fixed Amount</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Discount Value *"
                        value={newCoupon.discount_value || ""}
                        onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="number"
                        placeholder="Min Order Value"
                        value={newCoupon.min_order_value || ""}
                        onChange={(e) => setNewCoupon({ ...newCoupon, min_order_value: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                      <input
                        type="number"
                        placeholder="Max Discount"
                        value={newCoupon.max_discount || ""}
                        onChange={(e) => setNewCoupon({ ...newCoupon, max_discount: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleAddCoupon} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                        <Save className="h-4 w-4 inline mr-1" />
                        Save
                      </button>
                      <button onClick={() => setShowAddCoupon(false)} className="px-4 py-2 border border-border rounded-lg">
                        <X className="h-4 w-4 inline mr-1" />
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-secondary">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium">Code</th>
                          <th className="text-left p-3 text-sm font-medium">Type</th>
                          <th className="text-left p-3 text-sm font-medium">Value</th>
                          <th className="text-left p-3 text-sm font-medium">Min Order</th>
                          <th className="text-left p-3 text-sm font-medium">Status</th>
                          <th className="text-left p-3 text-sm font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coupons.map((coupon) => (
                          <tr key={coupon.id} className="border-t border-border">
                            <td className="p-3 text-sm font-mono font-medium">{coupon.code}</td>
                            <td className="p-3 text-sm capitalize">{coupon.discount_type}</td>
                            <td className="p-3 text-sm">
                              {coupon.discount_type === "percentage" ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
                            </td>
                            <td className="p-3 text-sm">₹{coupon.min_order_value || 0}</td>
                            <td className="p-3 text-sm">
                              <button
                                onClick={() => handleToggleCoupon(coupon)}
                                className={`px-2 py-1 rounded text-xs ${coupon.is_active ? "bg-green-500/20 text-green-600" : "bg-red-500/20 text-red-600"}`}
                              >
                                {coupon.is_active ? "Active" : "Inactive"}
                              </button>
                            </td>
                            <td className="p-3 text-sm">
                              <button onClick={() => handleDeleteCoupon(coupon.id)} className="p-1 hover:bg-destructive/20 rounded text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Edit Modals */}
        {editingProduct && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card rounded-xl border border-border p-6 w-full max-w-2xl space-y-4 my-8"
            >
              <h3 className="font-semibold text-lg">Edit Product</h3>
              
              {/* Image Uploader */}
              <ImageUploader
                images={editingProduct.images || []}
                onImagesChange={(images) => setEditingProduct({ ...editingProduct, images })}
              />
              
              <div className="grid md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Name"
                />
                <input
                  type="number"
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Price"
                />
                <input
                  type="number"
                  value={editingProduct.discount_percent || 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, discount_percent: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Discount %"
                />
                <input
                  type="text"
                  value={editingProduct.brand || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Brand"
                />
                <input
                  type="number"
                  value={editingProduct.stock || 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Stock"
                />
                <select
                  value={editingProduct.category_id || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value || null })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={editingProduct.sizes?.join(", ") || ""}
                  onChange={(e) => setEditingProduct({ 
                    ...editingProduct, 
                    sizes: e.target.value.split(",").map(s => s.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Sizes (comma separated)"
                />
                <input
                  type="text"
                  value={editingProduct.colors?.join(", ") || ""}
                  onChange={(e) => setEditingProduct({ 
                    ...editingProduct, 
                    colors: e.target.value.split(",").map(c => c.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                  placeholder="Colors (comma separated)"
                />
              </div>
              <textarea
                value={editingProduct.description || ""}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border min-h-[80px]"
                placeholder="Product Description"
              />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.is_active ?? true}
                    onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Active</span>
                </label>
              </div>
              <div className="flex gap-3">
                <button onClick={handleUpdateProduct} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                  Save Changes
                </button>
                <button onClick={() => setEditingProduct(null)} className="flex-1 py-2 border border-border rounded-lg">
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {editingCategory && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card rounded-xl border border-border p-6 w-full max-w-md space-y-4"
            >
              <h3 className="font-semibold text-lg">Edit Category</h3>
              <input
                type="text"
                value={editingCategory.name}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                placeholder="Name"
              />
              <input
                type="text"
                value={editingCategory.slug}
                onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                placeholder="Slug"
              />
              <input
                type="number"
                value={editingCategory.sort_order || 0}
                onChange={(e) => setEditingCategory({ ...editingCategory, sort_order: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border"
                placeholder="Sort Order"
              />
              <div className="flex gap-3">
                <button onClick={handleUpdateCategory} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                  Save Changes
                </button>
                <button onClick={() => setEditingCategory(null)} className="flex-1 py-2 border border-border rounded-lg">
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Admin;
