import { useEffect, useState } from "react";
import { Briefcase } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import ServiceCard from "@/components/ServiceCard";

interface Service {
  id: number;
  name: string;
  image_url: string;
  description?: string;
  price?: number;
  duration?: string;
  rating: number;
  category: string;
  review_count: number;
}

const Services = () => {
  const [services, setServices] = useState<Service[]>([]);
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    fetch(`${API_URL}/api/services`)
      .then((res) => res.json())
      .then((data) => {
        if (data.data) {
          setServices(data.data);
        }
      })
      .catch(console.error);
  }, []);

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Briefcase className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Semua Jasa</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((service) => (
            <ServiceCard 
              key={service.id} 
              id={String(service.id)}
              name={service.name}
              image={`${API_URL}${service.image_url}`}
              description={service.description}
              price={service.price}
              duration={service.duration}
              rating={service.rating}
              category={service.category}
            />
          ))}
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default Services;
