import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Star, Store, MapPin, Minus, Plus, ShoppingBag, MessageCircle, Terminal, UserCircle, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface Product {
  id: number;
  name: string;
  price: number;
  image_url: string;
  rating: number;
  shop_id: number;
  description: string;
  stock: number;
  sold_count: number; // Added sold_count
  shop_name: string;
  shop_logo_image_url: string;
  shop_location: string;
  shop_rating: number;
}

interface Review {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;
  comment: string;
  created_at: string;
  user_name: string;
  user_avatar: string;
}

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  
  const API_URL = "http://localhost:3001";

  const fetchProductAndReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const productResponse = await fetch(`${API_URL}/api/products/${id}`);
      const productData = await productResponse.json();
      if (!productResponse.ok) {
        throw new Error(productData.message || 'Failed to fetch product.');
      }
      setProduct(productData.data);
      setQuantity(1);

      const reviewsResponse = await fetch(`${API_URL}/api/reviews/${id}`);
      const reviewsData = await reviewsResponse.json();
      if (!reviewsResponse.ok) {
        throw new Error(reviewsData.message || 'Failed to fetch reviews.');
      }
      setReviews(reviewsData.data);

      if (user) {
        const currentUserReview = reviewsData.data.find((review: Review) => review.user_id === user.id);
        if (currentUserReview) {
          setUserReview(currentUserReview);
          setReviewRating(currentUserReview.rating);
          setReviewComment(currentUserReview.comment);
        } else {
          setUserReview(null);
          setReviewRating(0);
          setReviewComment("");
        }
      }

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductAndReviews();
  }, [id, user, token]); // Re-fetch when user changes to update userReview state

  const handleAddToCart = async () => {
    if (!user || !token) {
      toast({ title: "Login Required", description: "Please log in to add items to your cart.", variant: "destructive" });
      navigate('/auth');
      return;
    }
    if (!product) return;

    try {
      const response = await fetch(`${API_URL}/api/cart/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to add item to cart.');
      }
      toast({ title: "Success", description: `${quantity}x ${product.name} added to cart!` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleBuyNow = () => {
    // This would ideally add to cart and then navigate, or have a separate checkout flow
    navigate("/checkout/address");
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token || !product) {
      toast({ title: "Login Required", description: "Please log in to submit a review.", variant: "destructive" });
      navigate('/auth');
      return;
    }
    if (reviewRating === 0) {
      toast({ title: "Peringkat Dibutuhkan", description: "Mohon berikan peringkat bintang.", variant: "destructive" });
      return;
    }

    setIsSubmittingReview(true);
    try {
      const method = userReview ? 'PUT' : 'POST';
      const url = userReview ? `${API_URL}/api/reviews/${userReview.id}` : `${API_URL}/api/reviews`;
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ productId: product.id, rating: reviewRating, comment: reviewComment }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit review.');
      }
      toast({ title: "Success", description: "Ulasan berhasil dikirim!" });
      fetchProductAndReviews(); // Re-fetch product and reviews to update UI
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!user || !token || !userReview) return;

    try {
      const response = await fetch(`${API_URL}/api/reviews/${userReview.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': token },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete review.');
      }
      toast({ title: "Success", description: "Ulasan berhasil dihapus." });
      fetchProductAndReviews(); // Re-fetch product and reviews
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  if (loading) {
    return <div>Loading...</div>; // Replace with a proper skeleton loader
  }

  if (error || !product) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || "Product not found."}</AlertDescription>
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
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-2xl overflow-hidden bg-muted">
              <img
                src={`${API_URL}${product.image_url}`}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">{product.name}</h1>
              <div className="flex items-center gap-4 text-sm mb-4">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-semibold">{product.rating?.toFixed(1) || 'N/A'}</span>
                </div>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-muted-foreground">Stok: {product.stock}</span>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-muted-foreground">Terjual: {product.sold_count}</span>
              </div>
            </div>

            {/* Price */}
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-primary">
                  Rp {product.price.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="text-sm font-semibold mb-2 block">Jumlah</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-lg font-semibold w-12 text-center">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={quantity >= product.stock}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button onClick={handleAddToCart} variant="outline" className="flex-1 gap-2" disabled={product.stock === 0}>
                <ShoppingBag className="h-5 w-5" />
                Tambah ke Keranjang
              </Button>
              <Button onClick={handleBuyNow} className="flex-1" disabled={product.stock === 0}>
                Beli Sekarang
              </Button>
            </div>
          </div>
        </div>

        {/* Description */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <h2 className="text-xl font-bold mb-4">Deskripsi Produk</h2>
            <p className="text-muted-foreground leading-relaxed">{product.description}</p>
          </CardContent>
        </Card>

        {/* Shop Info */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted">
                  <img src={`${API_URL}${product.shop_logo_image_url}`} alt={product.shop_name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{product.shop_name}</h3>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span>{product.shop_rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span>{product.shop_location}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Chat
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/shops/${product.shop_id}`}>Kunjungi Toko</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reviews Section */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <h2 className="text-xl font-bold mb-4">Ulasan Produk ({reviews.length})</h2>
            {user && (!userReview || userReview.product_id !== product.id) && ( // Only show form if logged in and hasn't reviewed this product
              <form onSubmit={handleSubmitReview} className="space-y-4 mb-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-semibold text-lg">Tulis Ulasan Anda</h3>
                <div>
                  <Label htmlFor="rating">Peringkat</Label>
                  <div className="flex gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-6 w-6 cursor-pointer ${
                          star <= reviewRating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                        }`}
                        onClick={() => setReviewRating(star)}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="comment">Komentar</Label>
                  <Textarea
                    id="comment"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Bagikan pengalaman Anda tentang produk ini..."
                    rows={3}
                  />
                </div>
                <Button type="submit" disabled={isSubmittingReview}>
                  {isSubmittingReview ? "Mengirim..." : "Kirim Ulasan"}
                </Button>
              </form>
            )}

            {userReview && userReview.product_id === product.id && ( // Show edit/delete if user has reviewed this product
              <div className="space-y-4 mb-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-semibold text-lg">Ulasan Anda</h3>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-5 w-5 ${
                        star <= userReview.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-muted-foreground">{userReview.comment}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setReviewRating(userReview.rating); setReviewComment(userReview.comment); handleSubmitReview(new Event('submit')); }}>
                    <Edit className="h-4 w-4 mr-2" /> Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={handleDeleteReview}>
                    <Trash2 className="h-4 w-4 mr-2" /> Hapus
                  </Button>
                </div>
              </div>
            )}

            {reviews.length === 0 ? (
              <p className="text-muted-foreground">Belum ada ulasan untuk produk ini.</p>
            ) : (
              <div className="space-y-6">
                {reviews.map((review) => (
                  <div key={review.id} className="flex gap-4">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0">
                      {review.user_avatar ? (
                        <img src={review.user_avatar} alt={review.user_name} className="w-full h-full object-cover" />
                      ) : (
                        <UserCircle className="h-full w-full text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">{review.user_name}</p>
                      <div className="flex items-center gap-1 text-sm mb-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                            }`}
                          />
                        ))}
                        <span className="text-muted-foreground ml-2 text-xs">{new Date(review.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-muted-foreground">{review.comment}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default ProductDetail;

