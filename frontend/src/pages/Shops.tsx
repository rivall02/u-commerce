import { useEffect, useState } from "react";
import { Store, Terminal } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import ShopCard from "@/components/ShopCard";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Shop {
  id: number;
  name: string;
  logo_image_url: string;
  category: string; // Now from API
  rating: number; // Now from API
  location: string;
}

const Shops = () => {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchShops = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/shops`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch shops.');
        }
        setShops(data.data);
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

    fetchShops();
  }, []);

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Store className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Semua Toko</h1>
        </div>

        {loading ? (
          <p>Loading shops...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : shops.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Tidak ada toko ditemukan.</p>
        ) : (
          <div className="space-y-3">
            {shops.map((shop) => (
              <ShopCard 
                key={shop.id} 
                id={String(shop.id)}
                name={shop.name}
                logo={`${API_URL}${shop.logo_image_url}`}
                category={shop.category}
                rating={shop.rating}
                location={shop.location}
              />
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default Shops;
