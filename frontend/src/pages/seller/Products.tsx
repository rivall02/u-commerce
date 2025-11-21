import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plus, Search, Edit, Trash2, Eye, Terminal } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Product {
  id: number;
  name: string;
  image_url: string;
  price: number;
  promo_price?: number;
  is_featured: number;
  stock: number; // Now from DB
  sold_count: number; // Now from DB
  status: "active" | "inactive"; // Now from DB
}

const SellerProducts = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchProducts = async () => {
      if (!user || !token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${API_URL}/api/seller/products`, {
          headers: { 'Authorization': token },
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch products.');
        }
        setProducts(data.data); // Use actual status from backend
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [user, token]);

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': token! },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete product.');
      }
      setProducts(prevProducts => prevProducts.filter(p => p.id !== id));
      toast({
        title: "Success",
        description: `Product "${name}" has been deleted.`,
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (id: number, currentStatus: "active" | "inactive") => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      const response = await fetch(`${API_URL}/api/products/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token!,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to change product status to ${newStatus}.`);
      }
      setProducts(prevProducts =>
        prevProducts.map(p => (p.id === id ? { ...p, status: newStatus } : p))
      );
      toast({
        title: "Success",
        description: `Product status changed to ${newStatus}.`,
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to manage your products.
            </AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Manajemen Produk</h1>
            <p className="text-muted-foreground">Kelola semua produk toko Anda</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(-1)}>
              &larr; Kembali
            </Button>
            <Button asChild className="gap-2">
              <Link to="/seller/products/new">
                <Plus className="h-5 w-5" />
                Tambah Produk
              </Link>
            </Button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input placeholder="Cari produk..." className="pl-10" />
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <p>Loading products...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <Card key={product.id} className="border-border">
                <CardContent className="p-4">
                  <div className="relative mb-3">
                    <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                      <img src={`${API_URL}${product.image_url}`} alt={product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute top-2 left-2 flex gap-2">
                      {product.status === "inactive" ? (
                        <Badge variant="destructive">Tidak Aktif</Badge>
                      ) : (
                        <Badge variant="default">Aktif</Badge>
                      )}
                      {product.promo_price && product.promo_price > 0 && (
                        <Badge variant="secondary">Promo</Badge>
                      )}
                      {product.is_featured === 1 && (
                        <Badge variant="outline">Unggulan</Badge>
                      )}
                    </div>
                  </div>

                  <h3 className="font-bold text-lg mb-2">{product.name}</h3>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Harga</span>
                      {product.promo_price && product.promo_price > 0 ? (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground line-through">
                            Rp {product.price.toLocaleString("id-ID")}
                          </span>
                          <span className="font-bold text-primary">
                            Rp {product.promo_price.toLocaleString("id-ID")}
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-primary">
                          Rp {product.price.toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Stok</span>
                      <span className={product.stock === 0 ? "text-destructive font-semibold" : ""}>
                        {product.stock}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Terjual</span>
                      <span>{product.sold_count}</span> {/* Display sold_count */}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 gap-2" asChild>
                      <Link to={`/seller/products/${product.id}/edit`}>
                        <Edit className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => handleStatusChange(product.id, product.status)}
                    >
                      {product.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(product.id, product.name)}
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
    </div>
  );
};

export default SellerProducts;
