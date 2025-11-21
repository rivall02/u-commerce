import { useEffect, useState } from "react";
import { Store, Briefcase, Sparkles, Star, Terminal } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import CategoryButton from "@/components/CategoryButton";
import ProductCard from "@/components/ProductCard";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Define types for our data
interface Product {
  id: number;
  name: string;
  price: number;
  promo_price?: number;
  is_featured?: number;
  image_url: string;
  rating: number;
  shop_id: number;
  stock: number;
  sold_count: number;
  shopName?: string;
}

interface Shop {
  id: number;
  name: string;
  logo_image_url: string;
  location: string;
  category: string; // Added category
  rating: number; // Added rating
}

const Home = () => {
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [popularShops, setPopularShops] = useState<Shop[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [errorProducts, setErrorProducts] = useState<string | null>(null);
  const [loadingShops, setLoadingShops] = useState(true);
  const [errorShops, setErrorShops] = useState<string | null>(null);
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchProducts = async () => {
      setLoadingProducts(true);
      setErrorProducts(null);
      try {
        const response = await fetch(`${API_URL}/api/products`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch products.');
        }
        // Let's just take the first 4 as "trending" for now
        setTrendingProducts(data.data.slice(0, 4));
      } catch (err: any) {
        setErrorProducts(err.message);
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoadingProducts(false);
      }
    };

    const fetchShops = async () => {
      setLoadingShops(true);
      setErrorShops(null);
      try {
        const response = await fetch(`${API_URL}/api/shops`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch shops.');
        }
        setPopularShops(data.data);
      } catch (err: any) {
        setErrorShops(err.message);
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoadingShops(false);
      }
    };

    fetchProducts();
    fetchShops();
  }, []);

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Hero Banner */}
        <Card className="overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-background border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <Sparkles className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-bold text-foreground">
                Selamat Datang di U-Commerce!
              </h2>
            </div>
            <p className="text-muted-foreground">
              Platform jual-beli khusus mahasiswa. Temukan barang, makanan, dan jasa terbaik di kampus!
            </p>
          </CardContent>
        </Card>

        {/* Kategori Utama */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Kategori Utama</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <CategoryButton
              icon={Store}
              label="Toko"
              to="/shops"
              description="Belanja barang & makanan"
            />
            <CategoryButton
              icon={Briefcase}
              label="Jasa"
              to="/services"
              description="Temukan layanan kampus"
            />
          </div>
        </section>

        {/* Produk Trending */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">Sedang Trending</h2>
              <Badge variant="destructive" className="animate-pulse">
                HOT
              </Badge>
            </div>
          </div>
          {loadingProducts ? (
            <p>Loading trending products...</p>
          ) : errorProducts ? (
            <Alert variant="destructive">
              <Terminal className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{errorProducts}</AlertDescription>
            </Alert>
          ) : trendingProducts.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Tidak ada produk trending saat ini.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {trendingProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  id={String(product.id)}
                  name={product.name}
                  price={product.price}
                  promo_price={product.promo_price}
                  is_featured={product.is_featured}
                  rating={product.rating}
                  image={`${API_URL}${product.image_url}`}
                  stock={product.stock}
                  sold_count={product.sold_count}
                  shopName={product.shopName}
                />
              ))}
            </div>
          )}
        </section>

        {/* Toko Populer Preview */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Toko Terpopuler</h2>
            <a href="/shops" className="text-sm text-primary hover:underline">
              Lihat Semua
            </a>
          </div>
          {loadingShops ? (
            <p>Loading popular shops...</p>
          ) : errorShops ? (
            <Alert variant="destructive">
              <Terminal className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{errorShops}</AlertDescription>
            </Alert>
          ) : popularShops.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">Tidak ada toko populer saat ini.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {popularShops.map(shop => (
                <Card key={shop.id} className="hover-lift border-border">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                      {shop.logo_image_url ? (
                        <img src={`${API_URL}${shop.logo_image_url}`} alt={shop.name} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <Store className="h-8 w-8 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{shop.name}</h3>
                      <p className="text-sm text-muted-foreground">{shop.location}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Star className="h-3 w-3 fill-primary text-primary" />
                        <span className="text-xs text-muted-foreground">{shop.rating?.toFixed(1) || 'N/A'}</span>
                        <Badge variant="secondary" className="text-xs">{shop.category}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      <BottomNav />
    </div>
  );
};

export default Home;
