import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, Star, Terminal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

interface OrderItem {
  order_item_id: number;
  product_id: number;
  quantity: number;
  price_per_unit: number;
  product_name: string;
  image_url: string;
  shop_name: string;
  status: string; // Added status for individual item
}

interface Order {
  order_id: number;
  status: string; // This will be the derived overall status
  total_amount: number;
  shipping_address: string;
  created_at: string;
  items: OrderItem[];
}

const ProfileOrders = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = "http://localhost:3001";

  const fetchOrders = async () => {
    if (!user || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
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
      setOrders(data.data);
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

  useEffect(() => {
    fetchOrders();
  }, [user, token]);

  const handleCancelOrder = async (orderId: number) => {
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to cancel order.",
        variant: "destructive",
      });
      return;
    }

    if (!window.confirm(`Are you sure you want to cancel Order #${orderId}? This will cancel all items in this order.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/orders/${orderId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to cancel order.');
      }

      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.order_id === orderId
            ? {
                ...order,
                items: order.items.map(item => ({ ...item, status: 'cancelled' })),
                status: 'cancelled', // Overall order status becomes cancelled if buyer cancels
              }
            : order
        )
      );

      toast({
        title: "Success",
        description: "Order cancelled successfully.",
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  // Helper to derive overall order status from item statuses for frontend display
  const deriveOverallOrderStatus = (items: OrderItem[]): string => {
    if (items.length === 0) return 'pending';

    const allCancelled = items.every(item => item.status === 'cancelled');
    const allDelivered = items.every(item => item.status === 'delivered');
    const allShipped = items.every(item => item.status === 'shipped' || item.status === 'delivered');
    const allPaid = items.every(item => item.status === 'paid' || item.status === 'shipped' || item.status === 'delivered');

    if (allCancelled) return 'cancelled';
    if (allDelivered) return 'delivered';
    if (allShipped) return 'shipped';
    if (allPaid) return 'paid';
    return 'pending';
  };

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

  if (!user) {
    return (
      <div className="min-h-screen pb-20 bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to view your orders.
            </AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
          &larr; Kembali
        </Button>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Detail Pesanan Saya</h1>
          <p className="text-muted-foreground">Lihat detail dan kelola pesanan Anda</p>
        </div>

        {loading ? (
          <p>Loading orders...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Tidak ada pesanan</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusInfo = getStatusBadge(order.status);
              return (
                <Card key={order.order_id} className="border-border hover:border-primary transition-colors">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold text-lg">Order #{order.order_id}</h3>
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </div>
                    
                    {order.items.map((item, index) => {
                      const itemStatusInfo = getStatusBadge(item.status);
                      return (
                        <div key={item.order_item_id}>
                          <div className="flex gap-3 mb-3">
                            <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                              <img src={`${API_URL}${item.image_url}`} alt={item.product_name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground mb-1">{item.shop_name}</p>
                              <h4 className="font-semibold text-sm mb-1">{item.product_name}</h4>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">x{item.quantity}</span>
                                <span className="font-bold text-primary">
                                  Rp {(item.price_per_unit * item.quantity).toLocaleString("id-ID")}
                                </span>
                              </div>
                              <Badge variant={itemStatusInfo.variant} className="mt-1">
                                {itemStatusInfo.label}
                              </Badge>
                            </div>
                          </div>
                          {index < order.items.length - 1 && <Separator className="my-3" />}
                        </div>
                      );
                    })}

                    <div className="flex items-center justify-between pt-3 border-t border-border mt-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Total Belanja</p>
                        <span className="text-primary font-bold">
                          Rp {order.total_amount.toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        {order.items.every(item => item.status === "pending") && (
                          <>
                            <Button size="sm" variant="outline">Bayar</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleCancelOrder(order.order_id)}>Batalkan</Button>
                          </>
                        )}
                        {order.status === "shipped" && (
                          <Button size="sm" className="bg-primary">Ambil Pesanan</Button>
                        )}
                        {order.status === "delivered" && (
                          <Button size="sm" variant="outline" className="gap-2">
                            <Star className="h-4 w-4" />
                            Beri Penilaian
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};
export default ProfileOrders;