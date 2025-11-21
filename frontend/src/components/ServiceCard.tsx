import { Star, Clock } from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

interface ServiceCardProps {
  id: string;
  name: string;
  image: string;
  description?: string;
  price?: number;
  duration?: string;
  rating: number;
  category: string;
}

const ServiceCard = ({
  id,
  name,
  image,
  description,
  price,
  duration,
  rating,
  category,
}: ServiceCardProps) => {
  return (
    <Card className="overflow-hidden hover-lift border-border">
      <Link to={`/services/${id}`}> {/* Changed from /service/${id} to /services/${id} */}
        <div className="aspect-video overflow-hidden bg-muted relative">
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
          />
          <Badge className="absolute top-2 right-2 bg-card/90 text-foreground">
            {category}
          </Badge>
        </div>
      </Link>
      <CardContent className="p-4">
        <Link to={`/services/${id}`}> {/* Changed from /service/${id} to /services/${id} */}
          <h3 className="font-semibold text-base hover:text-primary transition-colors">
            {name}
          </h3>
        </Link>
        {description && (
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
            {description}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between">
          <div>
            {price && (
              <span className="text-primary font-bold text-lg">
                Rp {price.toLocaleString("id-ID")}
              </span>
            )}
            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-primary text-primary" />
                <span>{rating}</span>
              </div>
              {duration && (
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{duration}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button
          asChild
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          <Link to={`/services/${id}`}>Pesan Sekarang</Link> {/* Changed from /service/${id} to /services/${id} */}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ServiceCard;
