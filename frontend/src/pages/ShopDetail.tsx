import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Star, MapPin, Store, Package, Terminal } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import ProductCard from "@/components/ProductCard";

interface Shop {
  id: number;
  name: string;
  logo_image_url: string;
  location: string;
  category: string;
  rating: number;
}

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
  shopName: string; // Assuming this is returned by product API
}

const ShopDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchShopDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch shop details
        const shopResponse = await fetch(`${API_URL}/api/shops/${id}`);
        const shopData = await shopResponse.json();
        if (!shopResponse.ok) {
          throw new Error(shopData.message || 'Failed to fetch shop details.');
        }
        setShop(shopData.data);

        // Fetch products from this shop
        const productsResponse = await fetch(`${API_URL}/api/products?shop_id=${id}`); // Assuming products API can filter by shop_id
        const productsData = await productsResponse.json();
        if (!productsResponse.ok) {
          throw new Error(productsData.message || 'Failed to fetch shop products.');
        }
        setProducts(productsData.data);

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

    fetchShopDetails();
  }, [id, toast]);

  if (loading) {
    return <div>Loading...</div>; // Replace with a proper skeleton loader
  }

  if (error || !shop) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || "Shop not found."}</AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-6xl">
        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
          &larr; Kembali
        </Button>
        {/* Shop Header */}
        <Card className="border-border mb-6">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-muted flex-shrink-0">
              <img src={`${API_URL}${shop.logo_image_url}`} alt={shop.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-1">{shop.name}</h1>
              <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span>{shop.rating}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{shop.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Store className="h-4 w-4" />
                  <span>{shop.category}</span>
                </div>
              </div>
              <Button variant="outline" size="sm" className="gap-2">
                <MessageCircle className="h-4 w-4" />
                Chat Penjual
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Products from this Shop */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-4">Produk dari {shop.name}</h2>
          {products.length > 0 ? (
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
          ) : (
            <div className="text-center py-12">
              <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Toko ini belum memiliki produk.</p>
            </div>
          )}
        </div>

        {/* Services from this Shop (Placeholder for now) */}
        {/* <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-4">Layanan dari {shop.name}</h2>
          <div className="text-muted-foreground">Fitur layanan akan segera hadir.</div>
        </div> */}
      </main>

      <BottomNav />
    </div>
  );
};

export default ShopDetail;
