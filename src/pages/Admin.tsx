import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Shield, 
  Package, 
  FolderTree, 
  ShoppingBag, 
  Megaphone,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  ArrowLeft,
  Image as ImageIcon,
  Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Header from "@/components/Header";
import ImageUploader from "@/components/admin/ImageUploader";
import AdImageUploader from "@/components/admin/AdImageUploader";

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

interface Advertisement {
  id: string;
  title: string;
  subtitle: string | null;
  cta_text: string | null;
  cta_link: string | null;
  image_url: string | null;
  gradient_from: string | null;
  gradient_to: string | null;
  sort_order: number | null;
  is_active: boolean | null;
}

const Admin = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [activeTab, setActiveTab] = useState<"products" | "categories" | "orders" | "advertisements">("products");
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddAd, setShowAddAd] = useState(false);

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

  const [newAd, setNewAd] = useState({
    title: "",
    subtitle: "",
    cta_text: "Shop Now",
    cta_link: "/products",
    image_url: "",
    gradient_from: "#059669",
    gradient_to: "#10b981",
    sort_order: 0,
  });

  // Check if user is admin
  useEffect(() => {
    const checkAdminRole = async () => {
      if (!user) {
        setCheckingRole(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (error) {
          console.error("Error checking admin role:", error);
          setIsAdmin(false);
        } else {
          setIsAdmin(!!data);
          if (data) {
            fetchData();
          }
        }
      } catch (error) {
        console.error("Error checking admin role:", error);
        setIsAdmin(false);
      } finally {
        setCheckingRole(false);
      }
    };

    if (!authLoading) {
      checkAdminRole();
    }
  }, [user, authLoading]);

  const fetchData = async () => {
    setLoading(true);
    
    const [productsRes, categoriesRes, ordersRes, adsRes] = await Promise.all([
      supabase.from("products").select("id, name, price, discount_percent, brand, stock, is_active, category_id, images, description, sizes, colors").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("orders").select("id, created_at, total, order_status, payment_status, payment_method").order("created_at", { ascending: false }),
      supabase.from("advertisements").select("*").order("sort_order"),
    ]);

    if (productsRes.data) setProducts(productsRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    if (ordersRes.data) setOrders(ordersRes.data);
    if (adsRes.data) setAdvertisements(adsRes.data);
    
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
      console.error("Error adding product:", error);
      toast.error("Failed to add product: " + error.message);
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
      console.error("Error updating product:", error);
      toast.error("Failed to update product: " + error.message);
      return;
    }

    toast.success("Product updated");
    setEditingProduct(null);
    fetchData();
  };

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product: " + error.message);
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
      console.error("Error adding category:", error);
      toast.error("Failed to add category: " + error.message);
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
      console.error("Error updating category:", error);
      toast.error("Failed to update category: " + error.message);
      return;
    }

    toast.success("Category updated");
    setEditingCategory(null);
    fetchData();
  };

  const handleDeleteCategory = async (id: string) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      console.error("Error deleting category:", error);
      toast.error("Failed to delete category: " + error.message);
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
      console.error("Error updating order:", error);
      toast.error("Failed to update order: " + error.message);
      return;
    }

    toast.success("Order status updated");
    fetchData();
  };

  const handleAddAdvertisement = async () => {
    if (!newAd.title) {
      toast.error("Title is required");
      return;
    }

    const { error } = await supabase.from("advertisements").insert({
      title: newAd.title,
      subtitle: newAd.subtitle || null,
      cta_text: newAd.cta_text || "Shop Now",
      cta_link: newAd.cta_link || "/products",
      image_url: newAd.image_url || null,
      gradient_from: newAd.gradient_from || "#059669",
      gradient_to: newAd.gradient_to || "#10b981",
      sort_order: newAd.sort_order || 0,
      is_active: true,
    });

    if (error) {
      console.error("Error adding advertisement:", error);
      toast.error("Failed to add advertisement: " + error.message);
      return;
    }

    toast.success("Advertisement added");
    setShowAddAd(false);
    setNewAd({ title: "", subtitle: "", cta_text: "Shop Now", cta_link: "/products", image_url: "", gradient_from: "#059669", gradient_to: "#10b981", sort_order: 0 });
    fetchData();
  };

  const handleUpdateAdvertisement = async () => {
    if (!editingAd) return;

    const { error } = await supabase
      .from("advertisements")
      .update({
        title: editingAd.title,
        subtitle: editingAd.subtitle,
        cta_text: editingAd.cta_text,
        cta_link: editingAd.cta_link,
        image_url: editingAd.image_url,
        gradient_from: editingAd.gradient_from,
        gradient_to: editingAd.gradient_to,
        sort_order: editingAd.sort_order,
        is_active: editingAd.is_active,
      })
      .eq("id", editingAd.id);

    if (error) {
      console.error("Error updating advertisement:", error);
      toast.error("Failed to update advertisement: " + error.message);
      return;
    }

    toast.success("Advertisement updated");
    setEditingAd(null);
    fetchData();
  };

  const handleDeleteAdvertisement = async (id: string) => {
    const { error } = await supabase.from("advertisements").delete().eq("id", id);
    if (error) {
      console.error("Error deleting advertisement:", error);
      toast.error("Failed to delete advertisement: " + error.message);
      return;
    }
    toast.success("Advertisement deleted");
    fetchData();
  };

  const handleToggleAdStatus = async (ad: Advertisement) => {
    const { error } = await supabase
      .from("advertisements")
      .update({ is_active: !ad.is_active })
      .eq("id", ad.id);

    if (error) {
      console.error("Error toggling advertisement:", error);
      toast.error("Failed to update advertisement: " + error.message);
      return;
    }

    toast.success(`Advertisement ${ad.is_active ? "deactivated" : "activated"}`);
    fetchData();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  // Loading state
  if (authLoading || checkingRole) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Checking permissions...</p>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-card rounded-2xl border border-border p-8 text-center"
        >
          <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-display font-bold mb-2">Admin Access Required</h1>
          <p className="text-muted-foreground mb-6">
            Please log in with an admin account to access the dashboard.
          </p>
          <button
            onClick={() => navigate("/auth")}
            className="w-full py-3 tarbo-gradient text-primary-foreground rounded-lg font-semibold"
          >
            Go to Login
          </button>
          <button
            onClick={() => navigate("/")}
            className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  // Not an admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-card rounded-2xl border border-border p-8 text-center"
        >
          <Shield className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-display font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            Your account does not have admin privileges. Please contact an administrator if you believe this is an error.
          </p>
          <button
            onClick={() => navigate("/")}
            className="w-full py-3 tarbo-gradient text-primary-foreground rounded-lg font-semibold"
          >
            Back to Home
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
            onClick={handleSignOut}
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
            { key: "advertisements", label: "Ads", icon: Megaphone },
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
                      onImagesChange={(images) => setNewProduct(prev => ({ ...prev, images }))}
                    />
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Product Name *"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="number"
                        placeholder="Price *"
                        value={newProduct.price || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="number"
                        placeholder="Discount %"
                        value={newProduct.discount_percent || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, discount_percent: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="Brand"
                        value={newProduct.brand}
                        onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={newProduct.stock || ""}
                        onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <select
                        value={newProduct.category_id}
                        onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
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
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="Colors (comma separated, e.g., Red, Blue, Black)"
                        value={newProduct.colors}
                        onChange={(e) => setNewProduct({ ...newProduct, colors: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <textarea
                      placeholder="Product Description"
                      value={newProduct.description}
                      onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary rounded-lg border border-border min-h-[80px] outline-none focus:ring-2 focus:ring-primary"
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
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="Slug (e.g., mens-fashion) *"
                        value={newCategory.slug}
                        onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <select
                        value={newCategory.parent_id}
                        onChange={(e) => setNewCategory({ ...newCategory, parent_id: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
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
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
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

            {/* Advertisements Tab */}
            {activeTab === "advertisements" && (
              <div className="space-y-4">
                <button
                  onClick={() => setShowAddAd(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium"
                >
                  <Plus className="h-4 w-4" />
                  Add Advertisement
                </button>

                {showAddAd && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-card rounded-xl border border-border p-4 space-y-4"
                  >
                    <h3 className="font-semibold">Add New Advertisement</h3>
                    
                    {/* Image Uploader */}
                    <AdImageUploader
                      imageUrl={newAd.image_url}
                      onImageChange={(url) => setNewAd(prev => ({ ...prev, image_url: url }))}
                    />
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Title *"
                        value={newAd.title}
                        onChange={(e) => setNewAd({ ...newAd, title: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="Subtitle"
                        value={newAd.subtitle}
                        onChange={(e) => setNewAd({ ...newAd, subtitle: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="CTA Text (e.g., Shop Now)"
                        value={newAd.cta_text}
                        onChange={(e) => setNewAd({ ...newAd, cta_text: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="text"
                        placeholder="CTA Link (e.g., /products)"
                        value={newAd.cta_link}
                        onChange={(e) => setNewAd({ ...newAd, cta_link: e.target.value })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <input
                        type="number"
                        placeholder="Sort Order"
                        value={newAd.sort_order || ""}
                        onChange={(e) => setNewAd({ ...newAd, sort_order: Number(e.target.value) })}
                        className="px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                      />
                      <div className="flex gap-2 items-center">
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground">Gradient From</label>
                          <input
                            type="color"
                            value={newAd.gradient_from}
                            onChange={(e) => setNewAd({ ...newAd, gradient_from: e.target.value })}
                            className="w-full px-1 py-1 bg-secondary rounded-lg border border-border h-10"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground">Gradient To</label>
                          <input
                            type="color"
                            value={newAd.gradient_to}
                            onChange={(e) => setNewAd({ ...newAd, gradient_to: e.target.value })}
                            className="w-full px-1 py-1 bg-secondary rounded-lg border border-border h-10"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleAddAdvertisement} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                        <Save className="h-4 w-4 inline mr-1" />
                        Save
                      </button>
                      <button onClick={() => setShowAddAd(false)} className="px-4 py-2 border border-border rounded-lg">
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
                          <th className="text-left p-3 text-sm font-medium">Title</th>
                          <th className="text-left p-3 text-sm font-medium">CTA</th>
                          <th className="text-left p-3 text-sm font-medium">Link</th>
                          <th className="text-left p-3 text-sm font-medium">Order</th>
                          <th className="text-left p-3 text-sm font-medium">Status</th>
                          <th className="text-left p-3 text-sm font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {advertisements.map((ad) => (
                          <tr key={ad.id} className="border-t border-border">
                            <td className="p-3">
                              {ad.image_url ? (
                                <img 
                                  src={ad.image_url} 
                                  alt={ad.title}
                                  className="w-16 h-9 object-cover rounded"
                                />
                              ) : (
                                <div 
                                  className="w-16 h-9 rounded" 
                                  style={{ background: `linear-gradient(135deg, ${ad.gradient_from}, ${ad.gradient_to})` }}
                                />
                              )}
                            </td>
                            <td className="p-3 text-sm">{ad.title}</td>
                            <td className="p-3 text-sm">{ad.cta_text}</td>
                            <td className="p-3 text-sm text-muted-foreground">{ad.cta_link}</td>
                            <td className="p-3 text-sm">{ad.sort_order}</td>
                            <td className="p-3 text-sm">
                              <button
                                onClick={() => handleToggleAdStatus(ad)}
                                className={`px-2 py-1 rounded text-xs ${ad.is_active ? "bg-green-500/20 text-green-600" : "bg-red-500/20 text-red-600"}`}
                              >
                                {ad.is_active ? "Active" : "Inactive"}
                              </button>
                            </td>
                            <td className="p-3 text-sm">
                              <div className="flex gap-2">
                                <button onClick={() => setEditingAd(ad)} className="p-1 hover:bg-secondary rounded">
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDeleteAdvertisement(ad.id)} className="p-1 hover:bg-destructive/20 rounded text-destructive">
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
                onImagesChange={(images) => setEditingProduct(prev => prev ? { ...prev, images } : null)}
              />
              
              <div className="grid md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Name"
                />
                <input
                  type="number"
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Price"
                />
                <input
                  type="number"
                  value={editingProduct.discount_percent || 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, discount_percent: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Discount %"
                />
                <input
                  type="text"
                  value={editingProduct.brand || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Brand"
                />
                <input
                  type="number"
                  value={editingProduct.stock || 0}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Stock"
                />
                <select
                  value={editingProduct.category_id || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value || null })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Sizes (comma separated)"
                />
                <input
                  type="text"
                  value={editingProduct.colors?.join(", ") || ""}
                  onChange={(e) => setEditingProduct({ 
                    ...editingProduct, 
                    colors: e.target.value.split(",").map(c => c.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Colors (comma separated)"
                />
              </div>
              <textarea
                value={editingProduct.description || ""}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border min-h-[80px] outline-none focus:ring-2 focus:ring-primary"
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
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                placeholder="Name"
              />
              <input
                type="text"
                value={editingCategory.slug}
                onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                placeholder="Slug"
              />
              <input
                type="number"
                value={editingCategory.sort_order || 0}
                onChange={(e) => setEditingCategory({ ...editingCategory, sort_order: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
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

        {editingAd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card rounded-xl border border-border p-6 w-full max-w-lg space-y-4 my-8"
            >
              <h3 className="font-semibold text-lg">Edit Advertisement</h3>
              
              {/* Image Uploader */}
              <AdImageUploader
                imageUrl={editingAd.image_url || ""}
                onImageChange={(url) => setEditingAd(prev => prev ? { ...prev, image_url: url } : null)}
              />
              
              <div className="grid md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingAd.title}
                  onChange={(e) => setEditingAd({ ...editingAd, title: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Title"
                />
                <input
                  type="text"
                  value={editingAd.subtitle || ""}
                  onChange={(e) => setEditingAd({ ...editingAd, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Subtitle"
                />
                <input
                  type="text"
                  value={editingAd.cta_text || ""}
                  onChange={(e) => setEditingAd({ ...editingAd, cta_text: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="CTA Text"
                />
                <input
                  type="text"
                  value={editingAd.cta_link || ""}
                  onChange={(e) => setEditingAd({ ...editingAd, cta_link: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="CTA Link"
                />
                <input
                  type="number"
                  value={editingAd.sort_order || 0}
                  onChange={(e) => setEditingAd({ ...editingAd, sort_order: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-secondary rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Sort Order"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">Gradient From</label>
                  <input
                    type="color"
                    value={editingAd.gradient_from || "#059669"}
                    onChange={(e) => setEditingAd({ ...editingAd, gradient_from: e.target.value })}
                    className="w-full h-10 rounded-lg border border-border"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Gradient To</label>
                  <input
                    type="color"
                    value={editingAd.gradient_to || "#10b981"}
                    onChange={(e) => setEditingAd({ ...editingAd, gradient_to: e.target.value })}
                    className="w-full h-10 rounded-lg border border-border"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingAd.is_active ?? true}
                  onChange={(e) => setEditingAd({ ...editingAd, is_active: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm">Active</span>
              </label>
              <div className="flex gap-3">
                <button onClick={handleUpdateAdvertisement} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
                  Save Changes
                </button>
                <button onClick={() => setEditingAd(null)} className="flex-1 py-2 border border-border rounded-lg">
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
