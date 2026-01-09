import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import heroMens from "@/assets/hero-mens-fashion.jpg";
import heroKids from "@/assets/hero-kids-fashion.jpg";
import heroAccessories from "@/assets/hero-accessories.jpg";
import heroFootwear from "@/assets/hero-footwear.jpg";

const banners = [
  {
    id: 1,
    image: heroMens,
    title: "Premium Men's Collection",
    subtitle: "Up to 60% Off",
    cta: "Shop Now",
    category: "mens",
  },
  {
    id: 2,
    image: heroKids,
    title: "Kids Fashion Fest",
    subtitle: "Starting ₹299",
    cta: "Explore",
    category: "kids",
  },
  {
    id: 3,
    image: heroAccessories,
    title: "Luxury Accessories",
    subtitle: "Watches, Wallets & More",
    cta: "View Collection",
    category: "accessories",
  },
  {
    id: 4,
    image: heroFootwear,
    title: "Step into Style",
    subtitle: "Premium Footwear",
    cta: "Shop Footwear",
    category: "footwear",
  },
];

const HeroBanner = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const handleShopClick = (category: string, title: string) => {
    const element = document.getElementById(category);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    toast.success(`Exploring ${title}`);
  };

  return (
    <section className="relative w-full overflow-hidden bg-background">
      {/* Desktop Banner */}
      <div className="hidden md:block relative h-[400px] lg:h-[480px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
          >
            <img
              src={banners[currentIndex].image}
              alt={banners[currentIndex].title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container mx-auto">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="max-w-lg space-y-4"
                >
                  <h2 className="text-4xl lg:text-5xl font-display font-bold text-foreground">
                    {banners[currentIndex].title}
                  </h2>
                  <p className="text-xl lg:text-2xl text-primary font-semibold">
                    {banners[currentIndex].subtitle}
                  </p>
                  <button
                    onClick={() => handleShopClick(banners[currentIndex].category, banners[currentIndex].title)}
                    className="inline-flex items-center px-8 py-3 rounded-xl tarbo-gradient text-primary-foreground font-semibold hover:opacity-90 transition-opacity tarbo-shadow-glow"
                  >
                    {banners[currentIndex].cta}
                  </button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation Arrows */}
        <button
          onClick={goToPrevious}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          onClick={goToNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex ? "w-8 bg-primary" : "w-2 bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Mobile Banner */}
      <div className="md:hidden relative h-[280px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            <img
              src={banners[currentIndex].image}
              alt={banners[currentIndex].title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <h2 className="text-xl font-display font-bold text-foreground">
                {banners[currentIndex].title}
              </h2>
              <p className="text-primary font-semibold mb-2">
                {banners[currentIndex].subtitle}
              </p>
              <button
                onClick={() => handleShopClick(banners[currentIndex].category, banners[currentIndex].title)}
                className="inline-flex items-center px-5 py-2 rounded-lg tarbo-gradient text-primary-foreground text-sm font-semibold"
              >
                {banners[currentIndex].cta}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Mobile Dots */}
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex gap-1.5">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`h-1.5 rounded-full transition-all ${
                index === currentIndex ? "w-6 bg-primary" : "w-1.5 bg-foreground/30"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
