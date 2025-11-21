import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CreditCard, Wallet, Building, ChevronRight, Terminal } from "lucide-react";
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

const CheckoutPayment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [selectedPayment, setSelectedPayment] = useState("ewallet");
  const selectedAddress: Address | undefined = location.state?.selectedAddress;

  useEffect(() => {
    if (!selectedAddress) {
      toast({
        title: "Alamat Belum Dipilih",
        description: "Mohon pilih alamat pengiriman terlebih dahulu.",
        variant: "destructive",
      });
      navigate("/checkout/address");
    }
  }, [selectedAddress, navigate, toast]);

  const paymentMethods = [
    {
      id: "ewallet",
      name: "E-Wallet",
      icon: Wallet,
      options: ["GoPay", "OVO", "Dana", "ShopeePay"],
    },
    {
      id: "bank",
      name: "Transfer Bank",
      icon: Building,
      options: ["BCA", "Mandiri", "BNI", "BRI"],
    },
    {
      id: "card",
      name: "Kartu Kredit/Debit",
      icon: CreditCard,
      options: ["Visa", "Mastercard"],
    },
  ];

  const handleContinue = () => {
    navigate("/checkout/summary", { state: { selectedAddress, selectedPayment } });
  };

  if (!selectedAddress) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Alamat Belum Dipilih</AlertTitle>
            <AlertDescription>
              Mohon pilih alamat pengiriman terlebih dahulu.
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
          <h1 className="text-2xl font-bold text-foreground mb-2">Pilih Metode Pembayaran</h1>
          <p className="text-muted-foreground">Pilih cara pembayaran yang paling nyaman</p>
        </div>

        <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment} className="space-y-4 mb-6">
          {paymentMethods.map((method) => (
            <Card key={method.id} className="border-border hover:border-primary transition-colors cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <RadioGroupItem value={method.id} id={method.id} className="mt-1" />
                  <Label htmlFor={method.id} className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2 mb-2">
                      <method.icon className="h-5 w-5 text-primary" />
                      <span className="font-bold">{method.name}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {method.options.map((option) => (
                        <span key={option} className="text-xs bg-muted px-2 py-1 rounded">
                          {option}
                        </span>
                      ))}
                    </div>
                  </Label>
                </div>
              </CardContent>
            </Card>
          ))}
        </RadioGroup>
      </main>

      {/* Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 shadow-soft">
        <div className="container mx-auto max-w-3xl">
          <Button onClick={handleContinue} className="w-full gap-2">
            Lihat Ringkasan Pesanan
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPayment;
