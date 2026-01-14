import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Star, Heart, Zap } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviews: number;
  image: string;
}

const dealsProducts: Product[] = [
  {
    id: "1",
    name: "Premium Cotton T-Shirt",
    brand: "TARBO Essentials",
    price: 599,
    originalPrice: 1299,
    discount: 54,
    rating: 4.5,
    reviews: 234,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80",
  },
  {
    id: "2",
    name: "Chronograph Watch",
    brand: "TimeStyle",
    price: 2499,
    originalPrice: 5999,
    discount: 58,
    rating: 4.7,
    reviews: 189,
    image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400&q=80",
  },
  {
    id: "3",
    name: "Kids Denim Jacket",
    brand: "Little TARBO",
    price: 899,
    originalPrice: 1799,
    discount: 50,
    rating: 4.3,
    reviews: 76,
    image: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=400&q=80",
  },
  {
    id: "4",
    name: "Sports Running Shoes",
    brand: "StepForce",
    price: 1999,
    originalPrice: 3999,
    discount: 50,
    rating: 4.6,
    reviews: 312,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80",
  },
  {
    id: "5",
    name: "Aviator Sunglasses",
    brand: "ShadeMaster",
    price: 799,
    originalPrice: 1599,
    discount: 50,
    rating: 4.4,
    reviews: 145,
    image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&q=80",
  },
  {
    id: "6",
    name: "Slim Fit Jeans",
    brand: "DenimCraft",
    price: 1299,
    originalPrice: 2499,
    discount: 48,
    rating: 4.5,
    reviews: 267,
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400&q=80",
  },
];

const DealsSection = () => {
  return (
    <section className="py-8 md:py-12 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-2 mb-6">
          <Zap className="h-6 w-6 text-tarbo-gold fill-tarbo-gold" />
          <h2 className="text-xl md:text-2xl font-display font-bold text-foreground">
            Top Deals
          </h2>
          <span className="ml-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold">
            Limited Time
          </span>
        </div>

        {/* Desktop Grid */}
        <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {dealsProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>

        {/* Mobile Horizontal Scroll */}
        <div className="md:hidden overflow-x-auto scrollbar-hide -mx-4 px-4">
          <div className="flex gap-3 min-w-max pb-2">
            {dealsProducts.map((product, index) => (
              <div key={product.id} className="w-40">
                <ProductCard product={product} index={index} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const ProductCard = ({ product, index }: { product: Product; index: number }) => {
  const navigate = useNavigate();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    toast.success(isWishlisted ? "Removed from wishlist" : "Added to wishlist!");
  };

  const handleProductClick = () => {
    navigate(`/products`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={handleProductClick}
      className="group relative bg-card rounded-xl overflow-hidden border border-border hover:border-primary/30 transition-all tarbo-shadow hover:shadow-tarbo-lg cursor-pointer"
    >
      {/* Discount Badge */}
      <div className="absolute top-2 left-2 z-10 px-2 py-1 rounded-md tarbo-gradient text-primary-foreground text-xs font-bold">
        {product.discount}% OFF
      </div>

      {/* Wishlist Button */}
      <button 
        onClick={handleWishlist}
        className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
      >
        <Heart className={`h-4 w-4 transition-colors ${isWishlisted ? "fill-destructive text-destructive" : "text-muted-foreground hover:text-destructive"}`} />
      </button>

      {/* Image */}
      <div className="aspect-square overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* Content */}
      <div className="p-3">
        <p className="text-xs text-muted-foreground font-medium mb-1">{product.brand}</p>
        <h3 className="text-sm font-medium text-foreground line-clamp-2 mb-2 group-hover:text-primary transition-colors">
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-2">
          <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-primary/10">
            <span className="text-xs font-semibold text-primary">{product.rating}</span>
            <Star className="h-3 w-3 fill-primary text-primary" />
          </div>
          <span className="text-xs text-muted-foreground">({product.reviews})</span>
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-foreground">₹{product.price}</span>
          <span className="text-xs text-muted-foreground line-through">₹{product.originalPrice}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default DealsSection;
