import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import ProductCard from "@/components/ProductCard";
import ServiceCard from "@/components/ServiceCard";
import ShopCard from "@/components/ShopCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { SlidersHorizontal, X, Terminal } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Product {
  id: number;
  name: string;
  price: number;
  image_url: string;
  rating: number;
  shop_id: number;
  description: string;
  stock: number;
  sold_count: number; // Added sold_count
  shopName: string;
}

interface Service {
  id: number;
  name: string;
  category: string;
  image_url: string;
  rating: number;
  review_count: number;
  description: string;
  price: number;
  duration: string;
}

interface Shop {
  id: number;
  name: string;
  logo_image_url: string;
  location: string;
  category: string;
  rating: number;
}

const Search = () => {
  const location = useLocation();
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states (not yet connected to backend)
  const [priceRange, setPriceRange] = useState([0, 100000]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const categories = [
    { id: "food", label: "Makanan & Minuman" },
    { id: "accessories", label: "Aksesoris" },
    { id: "services", label: "Jasa" },
    { id: "stationery", label: "Alat Tulis" },
  ];

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get("query") || "";
    setSearchQuery(query);

    const fetchSearchResults = async () => {
      setLoading(true);
      setError(null);
      try {
        const [productsRes, servicesRes, shopsRes] = await Promise.all([
          fetch(`${API_URL}/api/products?query=${encodeURIComponent(query)}`),
          fetch(`${API_URL}/api/services?query=${encodeURIComponent(query)}`),
          fetch(`${API_URL}/api/shops?query=${encodeURIComponent(query)}`),
        ]);

        const productsData = await productsRes.json();
        const servicesData = await servicesRes.json();
        const shopsData = await shopsRes.json();

        if (!productsRes.ok || !servicesRes.ok || !shopsRes.ok) {
          throw new Error("Failed to fetch search results.");
        }

        setProducts(productsData.data);
        setServices(servicesData.data);
        setShops(shopsData.data);
      } catch (err: any) {
        setError(err.message);
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (query) {
      fetchSearchResults();
    } else {
      setLoading(false);
      setProducts([]);
      setServices([]);
      setShops([]);
    }
  }, [location.search, toast]);

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Price Range */}
      <div>
        <h3 className="font-bold mb-4">Rentang Harga</h3>
        <Slider
          value={priceRange}
          onValueChange={setPriceRange}
          max={100000}
          step={1000}
          className="mb-4"
        />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Rp {priceRange[0].toLocaleString("id-ID")}</span>
          <span>Rp {priceRange[1].toLocaleString("id-ID")}</span>
        </div>
      </div>

      {/* Categories */}
      <div>
        <h3 className="font-bold mb-4">Kategori</h3>
        <div className="space-y-3">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2">
              <Checkbox
                id={category.id}
                checked={selectedCategories.includes(category.id)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedCategories([...selectedCategories, category.id]);
                  } else {
                    setSelectedCategories(selectedCategories.filter((c) => c !== category.id));
                  }
                }}
              />
              <Label htmlFor={category.id} className="cursor-pointer">
                {category.label}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div>
        <h3 className="font-bold mb-4">Rating</h3>
        <div className="space-y-2">
          {[5, 4, 3].map((rating) => (
            <button key={rating} className="flex items-center gap-2 text-sm hover:text-primary transition-colors">
              <span>⭐</span>
              <span>{rating} ke atas</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const totalResults = products.length + services.length + shops.length;

  return (
    <div className="min-h-screen pb-20 bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Hasil Pencarian</h1>
            <p className="text-muted-foreground">
              {searchQuery ? `Menampilkan hasil untuk "${searchQuery}"` : "Masukkan kata kunci untuk mencari"}
            </p>
          </div>

          {/* Mobile Filter Button */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="gap-2 lg:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                Filter
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>Filter Produk</SheetTitle>
                <SheetDescription>Sesuaikan pencarian Anda</SheetDescription>
              </SheetHeader>
              <div className="mt-6">
                <FilterContent />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex gap-6">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <Card className="border-border sticky top-24">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold">Filter</h2>
                  <Button variant="ghost" size="sm" className="h-8 px-2">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <FilterContent />
              </CardContent>
            </Card>
          </aside>

          {/* Search Results */}
          <div className="flex-1">
            {loading ? (
              <p>Loading search results...</p>
            ) : error ? (
              <Alert variant="destructive">
                <Terminal className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : totalResults === 0 && searchQuery ? (
              <p className="text-muted-foreground text-center py-12">Tidak ada hasil ditemukan untuk "{searchQuery}".</p>
            ) : totalResults === 0 && !searchQuery ? (
              <p className="text-muted-foreground text-center py-12">Silakan masukkan kata kunci untuk mencari.</p>
            ) : (
              <div className="space-y-8">
                {products.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-4">Produk ({products.length})</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {products.map((product) => (
                        <ProductCard 
                          key={product.id} 
                          id={String(product.id)}
                          image={product.image_url}
                          name={product.name}
                          price={product.price}
                          rating={product.rating}
                          stock={product.stock} // Pass stock
                          sold_count={product.sold_count} // Pass sold_count
                          shopName={product.shopName}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {services.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-4">Jasa ({services.length})</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {services.map((service) => (
                        <ServiceCard key={service.id} {...service} />
                      ))}
                    </div>
                  </div>
                )}

                {shops.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-4">Toko ({shops.length})</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {shops.map((shop) => (
                        <ShopCard key={shop.id} {...shop} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default Search;