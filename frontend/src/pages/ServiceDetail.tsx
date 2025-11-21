import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Star, Briefcase, MessageCircle, Terminal } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Service {
  id: number;
  name: string;
  category: string;
  image_url: string;
  rating: number;
  review_count: number;
  description: string;
  price: number;
  duration: string;
}

const ServiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchService = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/services/${id}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch service.');
        }
        setService(data.data);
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

    fetchService();
  }, [id, toast]);

  if (loading) {
    return <div>Loading...</div>; // Replace with a proper skeleton loader
  }

  if (error || !service) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || "Service not found."}</AlertDescription>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Service Image */}
          <div className="aspect-square rounded-2xl overflow-hidden bg-muted">
            <img
              src={`${API_URL}${service.image_url}`}
              alt={service.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Service Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">{service.name}</h1>
              <div className="flex items-center gap-4 text-sm mb-4">
                <Badge variant="secondary">{service.category}</Badge>
                <Separator orientation="vertical" className="h-4" />
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-semibold">{service.rating} ({service.review_count} ulasan)</span>
                </div>
              </div>
            </div>

            {/* Price & Duration */}
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-primary">
                  Rp {service.price.toLocaleString("id-ID")}
                </span>
                <span className="text-muted-foreground">/ {service.duration}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 gap-2">
                <MessageCircle className="h-5 w-5" />
                Chat Penjual
              </Button>
              <Button className="flex-1">
                Pesan Sekarang
              </Button>
            </div>
          </div>
        </div>

        {/* Description */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <h2 className="text-xl font-bold mb-4">Deskripsi Layanan</h2>
            <p className="text-muted-foreground leading-relaxed">{service.description}</p>
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default ServiceDetail;
