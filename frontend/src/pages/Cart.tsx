import { Trash2, Plus, Minus, ShoppingBag, Terminal } from "lucide-react";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";

interface CartItem {
  id: number; // cart_item_id
  product_id: number;
  quantity: number;
  price_at_time: number;
  product_name: string;
  image_url: string;
  current_price: number;
  checked: boolean; // Managed locally
}

const Cart = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = "http://localhost:3001";

  const fetchCart = async () => {
    if (!user || !token) {
      setLoading(false);
      setError("Please log in to view your cart.");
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

      // Add local 'checked' state
      setCartItems(data.data.map((item: any) => ({ ...item, checked: true })));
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
    fetchCart();
  }, [user, token]);

  const updateQuantity = async (productId: number, change: number) => {
    if (!user || !token) return;

    const currentItem = cartItems.find(item => item.product_id === productId);
    if (!currentItem) return;

    const newQuantity = Math.max(1, currentItem.quantity + change);
    if (newQuantity === currentItem.quantity) return; // No change needed

    try {
      const response = await fetch(`${API_URL}/api/cart/update/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ quantity: newQuantity }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update quantity.');
      }

      setCartItems(items =>
        items.map(item =>
          item.product_id === productId ? { ...item, quantity: newQuantity } : item
        )
      );
      toast({
        title: "Success",
        description: "Cart quantity updated.",
      });
    } catch (err: any) {
      setError(err.message);
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const removeItem = async (productId: number) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_URL}/api/cart/remove/${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to remove item.');
      }

      setCartItems(items => items.filter(item => item.product_id !== productId));
      toast({
        title: "Success",
        description: "Item removed from cart.",
      });
    } catch (err: any) {
      setError(err.message);
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const toggleCheck = (id: number) => {
    setCartItems((items) =>
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const selectedItems = cartItems.filter((item) => item.checked);
  const subtotal = selectedItems.reduce(
    (sum, item) => sum + item.price_at_time * item.quantity,
    0
  );

  if (!user) {
    return (
      <div className="min-h-screen pb-32">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to view your cart.
            </AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-32">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <ShoppingBag className="h-6 w-6 text-foreground" />
          <h1 className="text-2xl font-bold text-foreground">Kantong Belanja</h1>
        </div>

        {loading ? (
          <p>Loading cart...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : cartItems.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-12 text-center">
              <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Kantong belanja masih kosong</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {cartItems.map((item) => (
              <Card key={item.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={() => toggleCheck(item.id)}
                      className="mt-1"
                    />
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img
                        src={`${API_URL}${item.image_url}`}
                        alt={item.product_name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm line-clamp-2">
                        {item.product_name}
                      </h3>
                      {/* Shop name is not directly available in cart_items, would need another join */}
                      {/* <p className="text-xs text-muted-foreground mt-1">
                        {item.shopName}
                      </p> */}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-primary font-bold">
                          Rp {item.price_at_time.toLocaleString("id-ID")}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product_id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product_id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:text-destructive flex-shrink-0"
                      onClick={() => removeItem(item.product_id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Checkout Bottom Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 bg-card border-t border-border shadow-strong p-4 z-40">
          <div className="container mx-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">
                Total ({selectedItems.length} item):
              </span>
              <span className="text-xl font-bold text-primary">
                Rp {subtotal.toLocaleString("id-ID")}
              </span>
            </div>
            <Button
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={selectedItems.length === 0}
              onClick={async () => {
                if (!user || !token) {
                  toast({
                    title: "Login Required",
                    description: "Please log in to proceed with checkout.",
                    variant: "destructive",
                  });
                  navigate('/auth');
                  return;
                }

                if (selectedItems.length === 0) {
                  toast({
                    title: "No items selected",
                    description: "Please select items to checkout.",
                    variant: "destructive",
                  });
                  return;
                }

                try {
                  // For now, use dummy values for shippingAddress and paymentMethod
                  // These will eventually come from CheckoutAddress and CheckoutPayment pages
                  const shippingAddress = "Dummy Address, 123 Street, City, Country";
                  const paymentMethod = "Credit Card";

                  const response = await fetch(`${API_URL}/api/cart/checkout`, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': token,
                    },
                    body: JSON.stringify({ shippingAddress, paymentMethod }),
                  });

                  const data = await response.json();

                  if (!response.ok) {
                    throw new Error(data.message || 'Failed to checkout.');
                  }

                  toast({
                    title: "Checkout Successful",
                    description: `Order #${data.orderId} created!`,
                  });
                  setCartItems([]); // Clear cart locally after successful checkout
                  navigate('/profile/orders'); // Navigate to orders page
                } catch (error: any) {
                  toast({
                    title: "Checkout Error",
                    description: error.message,
                    variant: "destructive",
                  });
                }
              }}
            >
              Bayar Sekarang
            </Button>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
};

export default Cart;
