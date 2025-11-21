import { Star, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

interface ShopCardProps {
  id: string;
  name: string;
  logo: string;
  category?: string;
  rating?: number;
  location: string;
}

const ShopCard = ({
  id,
  name,
  logo,
  category,
  rating,
  location,
}: ShopCardProps) => {
  return (
    <Link to={`/shops/${id}`}> {/* Changed from /shop/${id} to /shops/${id} */}
      <Card className="hover-lift border-border">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="relative">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-muted border-2 border-primary/20">
                <img
                  src={logo}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-base truncate hover:text-primary transition-colors">
                {name}
              </h3>
              {category && (
                <Badge variant="secondary" className="mt-1 text-xs">
                  {category}
                </Badge>
              )}
              <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                {rating && (
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    <span>{rating}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{location}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default ShopCard;
