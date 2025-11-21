import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { MapPin, Plus, ChevronRight, Terminal } from "lucide-react";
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

const CheckoutAddress = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = "http://localhost:3001";

  const fetchAddresses = async () => {
    if (!user || !token) {
      setLoading(false);
      setError("Authentication required to view addresses.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/addresses`, {
        headers: {
          'Authorization': token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch addresses.');
      }
      setAddresses(data.data);
      // Set default selected address if available
      const defaultAddress = data.data.find((addr: Address) => addr.is_default === 1);
      if (defaultAddress) {
        setSelectedAddressId(String(defaultAddress.id));
      } else if (data.data.length > 0) {
        setSelectedAddressId(String(data.data[0].id));
      }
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
    fetchAddresses();
  }, [user, token]);

  const handleContinue = () => {
    if (!selectedAddressId) {
      toast({
        title: "Pilih Alamat",
        description: "Mohon pilih alamat pengiriman terlebih dahulu.",
        variant: "destructive",
      });
      return;
    }
    const selectedAddress = addresses.find(addr => String(addr.id) === selectedAddressId);
    navigate("/checkout/payment", { state: { selectedAddress } });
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

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Pilih Alamat Pengiriman</h1>
          <p className="text-muted-foreground">Pastikan alamat pengiriman sudah benar</p>
        </div>

        {loading ? (
          <p>Loading addresses...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : addresses.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-12 text-center">
              <MapPin className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Anda belum memiliki alamat tersimpan.</p>
              <Button variant="outline" className="mt-4" onClick={() => navigate("/profile/addresses")}>
                Tambah Alamat Baru
              </Button>
            </CardContent>
          </Card>
        ) : (
          <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId} className="space-y-4 mb-4">
            {addresses.map((address) => (
              <Card key={address.id} className="border-border hover:border-primary transition-colors cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <RadioGroupItem value={String(address.id)} id={String(address.id)} className="mt-1" />
                    <Label htmlFor={String(address.id)} className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold">{address.label}</span>
                        {address.is_default === 1 && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Default</span>
                        )}
                      </div>
                      <p className="font-semibold text-foreground mb-1">{address.recipient_name}</p>
                      <p className="text-sm text-muted-foreground mb-1">{address.phone_number}</p>
                      <p className="text-sm text-muted-foreground">{`${address.street_address}, ${address.city}, ${address.postal_code}`}</p>
                    </Label>
                  </div>
                </CardContent>
              </Card>
            ))}
          </RadioGroup>
        )}

        {addresses.length > 0 && (
          <Button variant="outline" className="w-full gap-2 mb-6" onClick={() => navigate("/profile/addresses")}>
            <Plus className="h-4 w-4" />
            Tambah Alamat Baru
          </Button>
        )}
      </main>

      {/* Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 shadow-soft">
        <div className="container mx-auto max-w-3xl">
          <Button onClick={handleContinue} className="w-full gap-2" disabled={!selectedAddressId || loading}>
            Lanjut ke Pembayaran
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutAddress;
