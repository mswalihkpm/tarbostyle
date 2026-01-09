import { useState } from "react";
import { Search, ShoppingCart, User, Heart, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import tarboLogo from "@/assets/tarbo-logo.png";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="sticky top-0 z-50 w-full tarbo-glass border-b border-border">
      <div className="container mx-auto">
        {/* Desktop Header */}
        <div className="hidden md:flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 flex-shrink-0">
            <img src={tarboLogo} alt="TARBO STYLE" className="h-12 w-auto" />
            <div className="flex flex-col">
              <span className="font-display text-xl font-bold text-foreground">TARBO</span>
              <span className="text-xs font-medium text-primary -mt-1">STYLE</span>
            </div>
          </a>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search for products, brands and more"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-12 pr-4 rounded-xl bg-secondary border-none outline-none focus:ring-2 focus:ring-primary text-foreground placeholder:text-muted-foreground transition-all"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-secondary transition-colors">
              <User className="h-5 w-5" />
              <span className="font-medium">Login</span>
            </button>
            <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
              <Heart className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-medium">0</span>
            </button>
            <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-medium">0</span>
            </button>
          </div>
        </div>

        {/* Mobile Header */}
        <div className="md:hidden">
          <div className="flex items-center justify-between h-14 px-2">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-lg hover:bg-secondary transition-colors"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <a href="/" className="flex items-center gap-1">
              <img src={tarboLogo} alt="TARBO STYLE" className="h-8 w-auto" />
              <span className="font-display text-lg font-bold text-foreground">TARBO</span>
            </a>

            <div className="flex items-center gap-1">
              <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
                <Heart className="h-5 w-5" />
              </button>
              <button className="relative p-2 rounded-lg hover:bg-secondary transition-colors">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-medium">0</span>
              </button>
            </div>
          </div>

          {/* Mobile Search */}
          <div className="px-3 pb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 rounded-lg bg-secondary border-none outline-none focus:ring-2 focus:ring-primary text-sm text-foreground placeholder:text-muted-foreground transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-card border-t border-border"
          >
            <nav className="container py-4 space-y-2">
              {["Mens", "Kids", "Accessories", "Footwear"].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="block py-3 px-4 rounded-lg hover:bg-secondary font-medium transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item}
                </a>
              ))}
              <div className="pt-2 border-t border-border">
                <a href="#login" className="flex items-center gap-3 py-3 px-4 rounded-lg hover:bg-secondary transition-colors">
                  <User className="h-5 w-5" />
                  <span className="font-medium">Login / Register</span>
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
