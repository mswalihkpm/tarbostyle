import { Shirt, Watch, Baby, Footprints } from "lucide-react";
import { toast } from "sonner";

const categories = [
  { id: "mens", name: "Mens", icon: Shirt, color: "from-emerald-500 to-emerald-700" },
  { id: "kids", name: "Kids", icon: Baby, color: "from-green-400 to-green-600" },
  { id: "accessories", name: "Accessories", icon: Watch, color: "from-teal-500 to-teal-700" },
  { id: "footwear", name: "Footwear", icon: Footprints, color: "from-lime-500 to-lime-700" },
];

const CategoryNav = () => {
  const handleCategoryClick = (categoryName: string, categoryId: string) => {
    const element = document.getElementById(categoryId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    toast.success(`Browsing ${categoryName} collection`);
  };

  return (
    <nav className="bg-card border-b border-border">
      <div className="container mx-auto">
        {/* Desktop Category Nav */}
        <div className="hidden md:flex items-center justify-center gap-8 py-3">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category.name, category.id)}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div className={`p-3 rounded-xl bg-gradient-to-br ${category.color} group-hover:scale-110 transition-transform duration-300 shadow-tarbo`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{category.name}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Category Nav - Horizontal Scroll */}
        <div className="md:hidden overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-6 py-3 px-4 min-w-max">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.id}
                  onClick={() => handleCategoryClick(category.name, category.id)}
                  className="flex flex-col items-center gap-1.5 group"
                >
                  <div className={`p-2.5 rounded-lg bg-gradient-to-br ${category.color} group-active:scale-95 transition-transform shadow-tarbo`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-foreground">{category.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default CategoryNav;
