import { Flame, TrendingUp, Terminal } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import ProductCard from "@/components/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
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

const Trending = () => {
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchTrendingProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/products`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch products.');
        }
        // Simulate trending by sorting by rating (descending)
        const sortedProducts = data.data.sort((a: Product, b: Product) => b.rating - a.rating);
        setTrendingProducts(sortedProducts);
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

    fetchTrendingProducts();
  }, []);

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Flame className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Trending</h1>
          <Badge variant="destructive" className="animate-pulse">
            HOT
          </Badge>
        </div>

        <Tabs defaultValue="trending" className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-6">
            <TabsTrigger value="trending" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              Sedang Trending
            </TabsTrigger>
            <TabsTrigger value="flash-sale" className="gap-2">
              <Flame className="h-4 w-4" />
              Flash Sale
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trending">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Produk paling populer di kalangan mahasiswa minggu ini
              </p>
              {loading ? (
                <p>Loading trending products...</p>
              ) : error ? (
                <Alert variant="destructive">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : trendingProducts.length === 0 ? (
                <p className="text-muted-foreground text-center py-12">Tidak ada produk trending saat ini.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {trendingProducts.map((product) => (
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
                      // discount={product.discount} // No discount in backend yet
                    />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="flash-sale">
            <div className="space-y-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-sm font-semibold text-destructive">
                  ⚡ Flash Sale Berakhir Dalam: Segera Hadir
                </p>
              </div>
              <p className="text-muted-foreground text-center py-12">Tidak ada produk flash sale saat ini.</p>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <BottomNav />
    </div>
  );
};

export default Trending;