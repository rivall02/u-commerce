import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { MapPin, CreditCard, ShoppingBag, Terminal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Address {
  id: number;
  user_id: number;
  label: string;
  recipient_name: string;
  phone_number: string;
  street_address: string;
  city: string;
  postal_code: string;
  is_default: number; // 0 or 1
  created_at: string;
}

interface CartItem {
  id: number; // cart_item_id
  product_id: number;
  quantity: number;
  price_at_time: number;
  product_name: string;
  image_url: string;
  current_price: number;
}

const CheckoutSummary = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();
  const { toast } = useToast();

  const selectedAddress: Address | undefined = location.state?.selectedAddress;
  const selectedPaymentMethod: string | undefined = location.state?.selectedPayment;

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const API_URL = "http://localhost:3001";

  useEffect(() => {
    if (!selectedAddress || !selectedPaymentMethod) {
      toast({
        title: "Informasi Checkout Tidak Lengkap",
        description: "Mohon lengkapi langkah-langkah checkout terlebih dahulu.",
        variant: "destructive",
      });
      navigate("/checkout/address");
      return;
    }

    const fetchCart = async () => {
      if (!user || !token) {
        setLoading(false);
        setError("Authentication required to view cart.");
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/cart`, {
          headers: {
            'Authorization': token,
          },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch cart.');
        }
        setCartItems(data.data);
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

    fetchCart();
  }, [user, token, selectedAddress, selectedPaymentMethod, navigate, toast]);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price_at_time * item.quantity,
    0
  );
  const shippingCost = 0; // For now, assume free shipping
  const serviceFee = 1000; // For now, a fixed service fee
  const totalPayment = subtotal + shippingCost + serviceFee;

  const handleConfirmPayment = async () => {
    if (!user || !token || !selectedAddress || !selectedPaymentMethod) {
      toast({
        title: "Error",
        description: "Informasi checkout tidak lengkap.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(`${API_URL}/api/cart/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({
          shippingAddress: `${selectedAddress.street_address}, ${selectedAddress.city}, ${selectedAddress.postal_code}`,
          paymentMethod: selectedPaymentMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to complete checkout.');
      }

      toast({
        title: "Pesanan Berhasil Dibuat",
        description: `Pesanan Anda #${data.orderId} telah berhasil dibuat.`,
      });
      setCartItems([]); // Clear cart locally
      navigate("/profile/orders"); // Navigate to orders page
    } catch (err: any) {
      toast({
        title: "Error Checkout",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to proceed with checkout.
            </AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Navbar />
        <main className="container mx-auto px-4 py-6 max-w-3xl">
          <p>Loading order summary...</p>
        </main>
      </div>
    );
  }

  if (error || !selectedAddress || !selectedPaymentMethod || cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || "Informasi checkout tidak lengkap atau keranjang kosong."}</AlertDescription>
          </Alert>
          <Button className="mt-4" onClick={() => navigate("/checkout/address")}>Kembali ke Alamat</Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Ringkasan Pesanan</h1>
          <p className="text-muted-foreground">Periksa kembali pesanan Anda sebelum melanjutkan</p>
        </div>

        {/* Shipping Address */}
        <Card className="border-border mb-4">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary mt-0.5" />
              <div className="flex-1">
                <h3 className="font-bold mb-1">Alamat Pengiriman</h3>
                <p className="text-sm font-semibold">{selectedAddress.recipient_name} • {selectedAddress.phone_number}</p>
                <p className="text-sm text-muted-foreground">
                  {`${selectedAddress.street_address}, ${selectedAddress.city}, ${selectedAddress.postal_code}`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card className="border-border mb-4">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <CreditCard className="h-5 w-5 text-primary mt-0.5" />
              <div className="flex-1">
                <h3 className="font-bold mb-1">Metode Pembayaran</h3>
                <p className="text-sm text-muted-foreground">{selectedPaymentMethod}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Items */}
        <Card className="border-border mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <h3 className="font-bold">Produk Dipesan</h3>
            </div>
            <div className="space-y-4">
              {cartItems.map((item) => (
                <div key={item.id}>
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img src={`${API_URL}${item.image_url}`} alt={item.product_name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      {/* Shop name is not directly available in cart_items, would need another join */}
                      {/* <p className="text-xs text-muted-foreground mb-1">{item.shop}</p> */}
                      <h4 className="font-semibold text-sm mb-1">{item.product_name}</h4>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">x{item.quantity}</span>
                        <span className="font-bold text-primary">
                          Rp {(item.price_at_time * item.quantity).toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Separator logic needs adjustment if there's only one item or last item */}
                  {cartItems.indexOf(item) < cartItems.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Price Details */}
        <Card className="border-border">
          <CardContent className="p-4">
            <h3 className="font-bold mb-3">Rincian Pembayaran</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal Produk ({cartItems.reduce((acc, item) => acc + item.quantity, 0)} item)</span>
                <span>Rp {subtotal.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ongkos Kirim</span>
                <span className="text-green-600">Gratis</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Biaya Layanan</span>
                <span>Rp {serviceFee.toLocaleString("id-ID")}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between font-bold text-base">
                <span>Total Pembayaran</span>
                <span className="text-primary">Rp {totalPayment.toLocaleString("id-ID")}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 shadow-soft">
        <div className="container mx-auto max-w-3xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Total Pembayaran</span>
            <span className="text-xl font-bold text-primary">
              Rp {totalPayment.toLocaleString("id-ID")}
            </span>
          </div>
          <Button onClick={handleConfirmPayment} className="w-full" size="lg" disabled={isProcessing}>
            {isProcessing ? "Memproses..." : "Konfirmasi & Bayar"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSummary;
