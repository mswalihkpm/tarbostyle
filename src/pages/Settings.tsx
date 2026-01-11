import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  User, 
  MapPin, 
  Heart, 
  Package, 
  LogOut, 
  ChevronRight, 
  Settings as SettingsIcon,
  Shield
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const Settings = () => {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();
  const [showAdminLink, setShowAdminLink] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const menuItems = [
    {
      icon: User,
      label: "Profile",
      description: "View and edit your profile",
      onClick: () => toast.info("Profile page coming soon!"),
    },
    {
      icon: MapPin,
      label: "Addresses",
      description: "Manage delivery addresses",
      onClick: () => toast.info("Addresses page coming soon!"),
    },
    {
      icon: Heart,
      label: "Wishlist",
      description: "View saved items",
      onClick: () => navigate("/products"),
    },
    {
      icon: Package,
      label: "Orders",
      description: "Track your orders",
      onClick: () => navigate("/orders"),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8 animate-pulse">
          <div className="h-8 bg-secondary rounded w-1/4 mb-6" />
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-secondary rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6 pb-24">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-6">
          Settings
        </h1>

        {user ? (
          <>
            {/* User Info */}
            <div className="bg-card rounded-xl border border-border p-6 mb-6">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold text-lg">{user.email}</h2>
                  <p className="text-sm text-muted-foreground">
                    Member since {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="space-y-3 mb-6">
              {menuItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.label}
                    onClick={item.onClick}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="w-full flex items-center gap-4 p-4 bg-card rounded-xl border border-border hover:border-primary/50 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 text-left">
                      <span className="font-medium">{item.label}</span>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </motion.button>
                );
              })}
            </div>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-4 p-4 bg-destructive/10 rounded-xl border border-destructive/20 hover:bg-destructive/20 transition-colors"
            >
              <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <LogOut className="h-5 w-5 text-destructive" />
              </div>
              <span className="font-medium text-destructive">Sign Out</span>
            </button>

            {/* Hidden Admin Access - subtle link at bottom */}
            <div className="mt-12 pt-6 border-t border-border">
              <button
                onClick={() => setShowAdminLink(!showAdminLink)}
                className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
              >
                <SettingsIcon className="h-3 w-3 inline mr-1" />
                Advanced
              </button>
              
              {showAdminLink && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4"
                >
                  <button
                    onClick={() => navigate("/admin")}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Shield className="h-4 w-4" />
                    Admin Dashboard
                  </button>
                </motion.div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-card rounded-xl border border-border p-8 text-center">
            <User className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Sign in to continue</h2>
            <p className="text-muted-foreground mb-6">
              Access your profile, orders, and more
            </p>
            <button
              onClick={() => navigate("/auth")}
              className="px-6 py-3 tarbo-gradient text-primary-foreground rounded-lg font-medium"
            >
              Sign In
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Settings;
