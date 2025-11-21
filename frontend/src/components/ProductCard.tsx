import { Star, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";

interface ProductCardProps {
  id: string;
  image: string;
  name: string;
  price: number;
  promo_price?: number;
  is_featured?: number;
  rating: number;
  stock: number; // Added stock
  sold_count: number; // Added sold_count
  shopName?: string;
}

const ProductCard = ({
  id,
  image,
  name,
  price,
  promo_price,
  is_featured,
  rating,
  stock, // Destructure stock
  sold_count, // Destructure sold_count
  shopName,
}: ProductCardProps) => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const handleAddToCart = async () => {
    if (!user || !token) {
      toast({
        title: "Login Required",
        description: "Please log in to add items to your cart.",
        variant: "destructive",
      });
      navigate('/auth');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ productId: parseInt(id), quantity: 1 }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add item to cart.');
      }

      toast({
        title: "Success",
        description: `${name} added to cart!`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="overflow-hidden hover-lift border-border">
      <Link to={`/product/${id}`}>
        <div className="aspect-square overflow-hidden bg-muted relative">
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
          />
          {is_featured === 1 && (
            <Badge variant="secondary" className="absolute top-2 left-2">
              Unggulan
            </Badge>
          )}
        </div>
      </Link>
      <CardContent className="p-3">
        <Link to={`/product/${id}`}>
          <h3 className="font-medium text-sm line-clamp-2 hover:text-primary transition-colors">
            {name}
          </h3>
        </Link>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-primary font-bold text-lg">
            Rp {(promo_price || price).toLocaleString("id-ID")}
          </span>
          {promo_price && (
            <span className="text-muted-foreground text-xs line-through">
              Rp {price.toLocaleString("id-ID")}
            </span>
          )}
        </div>
        {promo_price && (
          <Badge variant="destructive" className="mt-1">
            PROMO
          </Badge>
        )}
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-primary text-primary" />
            <span>{rating}</span>
          </div>
          <div className="flex items-center gap-2">
            {stock !== undefined && <span>Stok: {stock}</span>}
            {sold_count !== undefined && <span>Terjual: {sold_count}</span>}
          </div>
        </div>
        {shopName && <p className="text-xs text-muted-foreground mt-1">{shopName}</p>}
      </CardContent>
      <CardFooter className="p-3 pt-0">
        <Button
          size="sm"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
          onClick={handleAddToCart}
          disabled={stock === 0} // Disable if stock is 0
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          {stock === 0 ? "Stok Habis" : "Tambah"}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ProductCard;
