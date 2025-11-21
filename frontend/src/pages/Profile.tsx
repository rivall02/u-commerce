import { useEffect, useState } from "react";
import { User, Edit, ShoppingBag, Settings, LogOut, Store, Terminal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/components/ui/use-toast";
import { Separator } from "@/components/ui/separator";

interface OrderItem {
  order_item_id: number;
  product_id: number;
  quantity: number;
  price_per_unit: number;
  product_name: string;
  image_url: string;
  shop_name: string;
}

interface Order {
  order_id: number;
  status: string;
  total_amount: number;
  shipping_address: string;
  created_at: string;
  items: OrderItem[];
}

const Profile = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const { toast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]); // Changed from recentOrders to orders
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [errorOrders, setErrorOrders] = useState<string | null>(null);

  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchOrders = async () => { // Changed function name
      if (!user || !token) {
        setLoadingOrders(false);
        return;
      }

      setLoadingOrders(true);
      setErrorOrders(null);
      try {
        const response = await fetch(`${API_URL}/api/orders`, {
          headers: {
            'Authorization': token,
          },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch orders.');
        }
        setOrders(data.data); // Set all orders
      } catch (err: any) {
        setErrorOrders(err.message);
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchOrders();
  }, [user, token]);

  const getStatusBadge = (status: string) => {
    const statusMap = {
      pending: { label: "Belum Dibayar", variant: "destructive" as const },
      paid: { label: "Dikemas", variant: "default" as const },
      shipped: { label: "Siap Diambil", variant: "secondary" as const },
      delivered: { label: "Selesai", variant: "outline" as const },
      cancelled: { label: "Dibatalkan", variant: "outline" as const },
    };
    return statusMap[status as keyof typeof statusMap] || { label: status, variant: "default" };
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen pb-20">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to view your profile.
            </AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        {/* Profile Header */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-muted border-4 border-primary/20">
                <img
                  src={"/placeholder.svg"} // Replace with user.avatar when available
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
                <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 gap-2"
                  onClick={() => navigate("/profile/edit")}
                >
                  <Edit className="h-4 w-4" />
                  Edit Profil
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="hover-lift border-border cursor-pointer" onClick={() => navigate("/profile/orders")}>
            <CardContent className="p-4 flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <ShoppingBag className="h-6 w-6 text-primary" />
              </div>
              <span className="text-sm font-medium">Pesanan Saya</span>
            </CardContent>
          </Card>
          {user.role === 'seller' && (
            <Card className="hover-lift border-border cursor-pointer" onClick={() => navigate("/seller/dashboard")}>
              <CardContent className="p-4 flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Store className="h-6 w-6 text-primary" />
                </div>
                <span className="text-sm font-medium">Mode Penjual</span>
              </CardContent>
            </Card>
          )}
          <Card className="hover-lift border-border cursor-pointer">
            <CardContent className="p-4 flex flex-col items-center gap-2">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <span className="text-sm font-medium">Pengaturan</span>
            </CardContent>
          </Card>
        </div>

        {/* Orders Section with Tabs */}
        <div className="mb-6">
          <h3 className="text-lg font-bold text-foreground mb-4">Pesanan Saya</h3>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="w-full grid grid-cols-5">
              <TabsTrigger value="all" className="text-xs">Semua</TabsTrigger>
              <TabsTrigger value="pending" className="text-xs">Belum Dibayar</TabsTrigger>
              <TabsTrigger value="paid" className="text-xs">Dikemas</TabsTrigger>
              <TabsTrigger value="shipped" className="text-xs">Siap Diambil</TabsTrigger>
              <TabsTrigger value="delivered" className="text-xs">Selesai</TabsTrigger>
            </TabsList>

            {["all", "pending", "paid", "shipped", "delivered"].map((tab) => (
              <TabsContent key={tab} value={tab} className="mt-4">
                <div className="space-y-3">
                  {orders
                    .filter((order) => tab === "all" || order.status === tab)
                    .map((order) => {
                      const statusInfo = getStatusBadge(order.status);
                      const firstItem = order.items[0]; // Assuming each order has at least one item
                      return (
                        <Card key={order.order_id} className="border-border hover:border-primary transition-colors cursor-pointer" onClick={() => navigate(`/profile/orders`)}>
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-semibold text-sm">{firstItem?.shop_name || 'N/A'}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {firstItem?.product_name || 'Produk tidak diketahui'}
                                  {order.items.length > 1 && ` dan ${order.items.length - 1} produk lainnya`}
                                </p>
                              </div>
                              <Badge variant={statusInfo.variant}>
                                {statusInfo.label}
                              </Badge>
                            </div>
                            <div className="flex justify-between items-center mt-3">
                              <span className="text-primary font-bold">
                                Rp {order.total_amount.toLocaleString("id-ID")}
                              </span>
                              {order.status === "pending" && (
                                <Button size="sm" variant="destructive" onClick={(e) => { e.stopPropagation(); /* handle cancel logic */ }}>
                                  Batalkan
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  {orders.filter((order) => tab === "all" || order.status === tab).length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      Tidak ada pesanan
                    </p>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Logout */}
        <Button
          variant="outline"
          className="w-full gap-2 text-destructive hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </main>

      <BottomNav />
    </div>
  );
};

export default Profile;
