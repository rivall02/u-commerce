import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  ShoppingBag,
  Package,
  Star,
  Plus,
  Eye,
  DollarSign,
  Terminal,
  Settings,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Define types for data that will eventually come from API
interface Stat {
  label: string;
  value: string;
  icon: React.ElementType;
  trend?: string;
}

interface RecentOrder {
  order_id: number;
  status: string;
  total_amount: number;
  created_at: string;
  customer_name: string;
  product_name: string;
  quantity: number;
  price_per_unit: number;
}

interface FeaturedProduct {
  id: number;
  name: string;
  image_url: string;
  price: number;
  stock: number;
  // isPromo?: boolean; // Not in DB yet
  // isNew?: boolean; // Not in DB yet
}

const SellerDashboard = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [stats, setStats] = useState<Stat[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!user || !token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Fetch Stats
        const statsResponse = await fetch(`${API_URL}/api/seller/stats`, {
          headers: { 'Authorization': token },
        });
        const statsData = await statsResponse.json();
        if (!statsResponse.ok) {
          throw new Error(statsData.message || 'Failed to fetch stats.');
        }
        setStats([
          { label: "Total Pendapatan", value: `Rp ${statsData.data.totalRevenue.toLocaleString("id-ID")}`, icon: DollarSign, trend: "" },
          { label: "Pesanan Baru", value: String(statsData.data.newOrders), icon: ShoppingBag, trend: "" },
          { label: "Produk Aktif", value: String(statsData.data.activeProducts), icon: Package, trend: "" },
          { label: "Rating Toko", value: String(statsData.data.shopRating), icon: Star, trend: "" },
        ]);

        // Fetch Recent Orders
        const ordersResponse = await fetch(`${API_URL}/api/seller/recent-orders`, {
          headers: { 'Authorization': token },
        });
        const ordersData = await ordersResponse.json();
        if (!ordersResponse.ok) {
          throw new Error(ordersData.message || 'Failed to fetch recent orders.');
        }
        setRecentOrders(ordersData.data);

        // Fetch Featured Products
        const productsResponse = await fetch(`${API_URL}/api/seller/featured-products`, {
          headers: { 'Authorization': token },
        });
        const productsData = await productsResponse.json();
        if (!productsResponse.ok) {
          throw new Error(productsData.message || 'Failed to fetch featured products.');
        }
        setFeaturedProducts(productsData.data);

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

    fetchData();
  }, [user, token]);

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to view your seller dashboard.
            </AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6">
        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
          &larr; Kembali
        </Button>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard Penjual</h1>
            <p className="text-muted-foreground">Kelola toko dan produk Anda</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/seller/products">
                <Package className="h-5 w-5 mr-2" />
                Menu Produk
              </Link>
            </Button>
            <Button asChild className="gap-2">
              <Link to="/seller/products/new">
                <Plus className="h-5 w-5" />
                Tambah Produk
              </Link>
            </Button>
          </div>
        </div>

        {loading ? (
          <p>Loading dashboard data...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {stats.map((stat) => (
                <Card key={stat.label} className="border-border">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <stat.icon className="h-5 w-5 text-primary" />
                      {stat.trend && (
                        <span className="text-sm text-green-600 font-semibold">{stat.trend}</span>
                      )}
                    </div>
                    <p className="text-2xl font-bold text-foreground mb-1">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders */}
              <Card className="border-border lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Pesanan Terbaru</CardTitle>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/seller/orders">Lihat Semua</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {recentOrders.length > 0 ? (
                      recentOrders.map((order) => (
                        <div key={order.order_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{order.product_name}</p>
                            <p className="text-xs text-muted-foreground">{order.customer_name} • {order.order_id}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm text-primary">
                              Rp {order.total_amount.toLocaleString("id-ID")}
                            </p>
                            <Badge variant="secondary" className="text-xs">
                              {order.status === "pending" && "Menunggu"}
                              {order.status === "packed" && "Dikemas"}
                              {order.status === "ready" && "Siap"}
                              {order.status === "shipped" && "Dikirim"}
                              {order.status === "delivered" && "Selesai"}
                            </Badge>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-4">Tidak ada pesanan terbaru.</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Featured Products */}
              <Card className="border-border">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Produk Unggulan</CardTitle>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/seller/products">Kelola</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {featuredProducts.length > 0 ? (
                      featuredProducts.map((product) => (
                        <div key={product.id} className="flex gap-3 p-3 bg-muted/50 rounded-lg">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                            <img src={`${API_URL}${product.image_url}`} alt={product.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start gap-2 mb-1">
                              <p className="font-semibold text-sm flex-1">{product.name}</p>
                              {/* {product.isPromo && <Badge variant="destructive" className="text-xs">Promo</Badge>} */}
                              {/* {product.isNew && <Badge variant="default" className="text-xs">Baru</Badge>} */}
                            </div>
                            <p className="text-sm font-bold text-primary">
                              Rp {product.price.toLocaleString("id-ID")}
                            </p>
                            <p className="text-xs text-muted-foreground">Stok: {product.stock}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-4">Tidak ada produk unggulan.</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Pengaturan Card */}
              <Card className="hover-lift border-border cursor-pointer" onClick={() => navigate("/seller/settings")}>
                <CardContent className="p-4 flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Settings className="h-6 w-6 text-primary" />
                  </div>
                  <span className="text-sm font-medium">Pengaturan</span>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default SellerDashboard;
