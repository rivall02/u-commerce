import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MessageCircle,
  Package,
  Terminal,
  Clock,
  Shirt,
  Truck,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Link, useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

interface SellerOrderItem {
  order_item_id: number;
  product_id: number;
  quantity: number;
  price_per_unit: number;
  product_name: string;
  image_url: string;
  status: string; // Added status for individual item
}

interface SellerOrder {
  order_id: number;
  status: string; // This will be the derived overall status
  total_amount: number;
  shipping_address: string;
  created_at: string;
  customer_name: string;
  items: SellerOrderItem[];
}

const SellerOrders = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = "http://localhost:3001";

  const fetchOrders = async () => {
    if (!user || !token) {
      setLoading(false);
      setError("Please log in as a seller to view orders.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/seller/orders`, {
        headers: {
          Authorization: token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch seller orders.");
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

  const handleItemStatusChange = async (orderId: number, orderItemId: number, newStatus: string) => {
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to update order item status.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/seller/orders/${orderId}/items/${orderItemId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to update order item ${orderItemId} status to ${newStatus}.`);
      }

      // Optimistically update the UI
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.order_id === orderId
            ? {
                ...order,
                items: order.items.map(item =>
                  item.order_item_id === orderItemId ? { ...item, status: newStatus } : item
                ),
                // Re-derive overall order status based on updated item statuses
                status: deriveOverallOrderStatus(order.items.map(item =>
                  item.order_item_id === orderItemId ? { ...item, status: newStatus } : item
                )),
              }
            : order
        )
      );

      toast({
        title: "Success",
        description: `Order item ${orderItemId} status updated to ${newStatus}.`,
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleCancelOrderItems = async (orderId: number) => {
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to cancel order items.",
        variant: "destructive",
      });
      return;
    }

    if (!window.confirm(`Are you sure you want to cancel all your items in Order #${orderId}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/seller/orders/${orderId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to cancel order items in order ${orderId}.`);
      }

      // Re-fetch orders to get the updated statuses for all items and overall order
      fetchOrders();

      toast({
        title: "Success",
        description: `Your items in Order ${orderId} have been cancelled.`,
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
  const deriveOverallOrderStatus = (items: SellerOrderItem[]): string => {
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
      pending: { label: "Menunggu Konfirmasi", variant: "destructive" as const, icon: Clock },
      packed: { label: "Dikemas", variant: "default" as const, icon: Shirt },
      shipped: { label: "Dikirim", variant: "secondary" as const, icon: Truck },
      delivered: { label: "Selesai", variant: "outline" as const, icon: CheckCircle },
      cancelled: { label: "Dibatalkan", variant: "outline" as const, icon: XCircle },
    };
    return statusMap[status as keyof typeof statusMap] || { label: status, variant: "default" as const, icon: Clock };
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> as a seller to view your orders.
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
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Manajemen Pesanan</h1>
          <p className="text-muted-foreground">Kelola semua pesanan dari pelanggan</p>
        </div>

        {loading ? (
          <p>Loading orders...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="w-full grid grid-cols-6 mb-6">
              <TabsTrigger value="all">Semua</TabsTrigger>
              <TabsTrigger value="pending">Baru</TabsTrigger>
              <TabsTrigger value="packed">Dikemas</TabsTrigger>
              <TabsTrigger value="shipped">Dikirim</TabsTrigger>
              <TabsTrigger value="delivered">Selesai</TabsTrigger>
              <TabsTrigger value="cancelled">Dibatalkan</TabsTrigger>
            </TabsList>

            {["all", "pending", "packed", "shipped", "delivered", "cancelled"].map((tab) => (
              <TabsContent key={tab} value={tab}>
                <div className="space-y-4">
                  {orders
                    .filter((order) => tab === "all" || deriveOverallOrderStatus(order.items) === tab)
                    .map((order) => {
                      const statusInfo = getStatusBadge(deriveOverallOrderStatus(order.items));
                      return (
                        <Card key={order.order_id} className="border-border">
                          <CardContent className="p-4">
                            <div className="flex flex-col gap-4">
                              {/* Order Header */}
                              <div className="flex items-center justify-between">
                                <h3 className="font-bold">Order #{order.order_id}</h3>
                                <Badge variant={statusInfo.variant}>
                                  <statusInfo.icon className="h-4 w-4 mr-1" />
                                  {statusInfo.label}
                                </Badge>
                              </div>

                              {/* Customer Info */}
                              <div className="text-sm">
                                <p className="font-semibold">{order.customer_name}</p>
                                <p className="text-muted-foreground">{order.shipping_address}</p>
                                <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                              </div>

                              <Separator />

                              {/* Order Items */}
                              {order.items.map((item, itemIndex) => {
                                const itemStatusInfo = getStatusBadge(item.status);
                                return (
                                  <div key={item.order_item_id}>
                                    <div className="flex gap-3 items-center">
                                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                                        <img
                                          src={`${API_URL}${item.image_url}`}
                                          alt={item.product_name}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>
                                      <div className="flex-1">
                                        <h4 className="font-semibold text-sm">{item.product_name}</h4>
                                        <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                                        <p className="text-sm font-bold text-primary">
                                          Rp {(item.price_per_unit * item.quantity).toLocaleString("id-ID")}
                                        </p>
                                        <Badge variant={itemStatusInfo.variant} className="mt-1">
                                          {itemStatusInfo.label}
                                        </Badge>
                                      </div>
                                      <div className="flex flex-col gap-1">
                                        {item.status === "pending" && (
                                          <Button
                                            size="sm"
                                            onClick={() => handleItemStatusChange(order.order_id, item.order_item_id, "packed")}
                                          >
                                            Kemas
                                          </Button>
                                        )}
                                        {item.status === "packed" && (
                                          <Button
                                            size="sm"
                                            onClick={() => handleItemStatusChange(order.order_id, item.order_item_id, "shipped")}
                                          >
                                            Kirim
                                          </Button>
                                        )}
                                        {item.status === "shipped" && (
                                          <Button
                                            size="sm"
                                            onClick={() => handleItemStatusChange(order.order_id, item.order_item_id, "delivered")}
                                          >
                                            Selesai
                                          </Button>
                                        )}
                                        {(item.status !== "cancelled" && item.status !== "delivered") && (
                                          <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => handleItemStatusChange(order.order_id, item.order_item_id, "cancelled")}
                                          >
                                            Batalkan Item
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                    {itemIndex < order.items.length - 1 && <Separator className="my-3" />}
                                  </div>
                                );
                              })}

                              <Separator />

                              {/* Order Total & Actions */}
                              <div className="flex justify-between items-center mt-3">
                                <div className="text-right">
                                  <p className="text-sm text-muted-foreground mb-1">Total</p>
                                  <p className="text-xl font-bold text-primary">
                                    Rp {order.total_amount.toLocaleString("id-ID")}
                                  </p>
                                </div>
                                <div className="flex flex-col gap-2">
                                  <Button variant="outline" size="sm" className="gap-2">
                                    <MessageCircle className="h-4 w-4" />
                                    Chat Pembeli
                                  </Button>
                                  {(order.status !== "cancelled" && order.status !== "delivered") && (
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => handleCancelOrderItems(order.order_id)}
                                    >
                                      Batalkan Semua Item Saya
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  {orders
                    .filter((order) => tab === "all" || deriveOverallOrderStatus(order.items) === tab)
                    .length === 0 && (
                    <div className="text-center py-12">
                      <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Belum ada pesanan</p>
                    </div>
                  )}
                </div>
              </TabsContent>
                                            ))}
                                          </Tabs>
                                        )}
                                      </main>
                                    </div>
                                  );
                                };
export default SellerOrders;
