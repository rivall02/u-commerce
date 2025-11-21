import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Upload, X, Terminal } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const SellerProductForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const { user, token } = useAuth();
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    category: "",
    promo_price: "",
    isFeatured: false,
  });
  const [isPromo, setIsPromo] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const newSelectedFiles = [...selectedFiles, ...filesArray].slice(0, 8); // Limit to 8 files
      setSelectedFiles(newSelectedFiles);

      const newImagePreviews: string[] = [];
      newSelectedFiles.forEach(file => {
        newImagePreviews.push(URL.createObjectURL(file));
      });
      setImages(newImagePreviews);
    }
  };

  const handleRemoveImage = (index: number) => {
    const newSelectedFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newSelectedFiles);
    const newImagePreviews = images.filter((_, i) => i !== index);
    setImages(newImagePreviews);
    // Revoke object URL to free up memory
    URL.revokeObjectURL(images[index]);
  };

  useEffect(() => {
    if (isEdit) {
      const fetchProduct = async () => {
        setLoading(true);
        try {
          const response = await fetch(`${API_URL}/api/products/${id}`);
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch product data.');
          }
          const { name, description, price, stock, category, promo_price, is_featured } = data.data;
          setFormData({
            name: name || "",
            description: description || "",
            price: price || "",
            stock: stock || "",
            category: category || "",
            promo_price: promo_price || "",
            isFeatured: is_featured === 1,
          });
          if (promo_price) {
            setIsPromo(true);
          }
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };
      fetchProduct();
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setError(null);

    const formDataToSend = new FormData();
    formDataToSend.append('name', formData.name);
    formDataToSend.append('description', formData.description);
    formDataToSend.append('price', formData.price);
    formDataToSend.append('stock', formData.stock);
    formDataToSend.append('category', formData.category);
    formDataToSend.append('promo_price', formData.promo_price);
    formDataToSend.append('is_featured', formData.isFeatured ? '1' : '0');
    formDataToSend.append('shop_id', String(user.id === 1 ? 1 : 2)); // Assuming shop_id logic

    selectedFiles.forEach((file) => {
      formDataToSend.append('images', file);
    });

    const url = isEdit ? `${API_URL}/api/products/${id}` : `${API_URL}/api/products`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': token!,
          // 'Content-Type': 'multipart/form-data' is automatically set by fetch when sending FormData
        },
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to ${isEdit ? 'update' : 'create'} product.`);
      }
      toast({
        title: "Success",
        description: `Product successfully ${isEdit ? 'updated' : 'created'}.`,
      });
      navigate(`/seller/products?refresh=${Date.now()}`);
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

  return (
    <div className="min-h-screen bg-background pb-12">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              {isEdit ? "Edit Produk" : "Tambah Produk Baru"}
            </h1>
            <p className="text-muted-foreground">
              {isEdit ? "Perbarui informasi produk" : "Lengkapi informasi produk yang akan dijual"}
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate(-1)}>
            &larr; Kembali
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Product Images */}
            <Card className="border-border">
              <CardContent className="p-6">
                <Label className="text-base font-bold mb-4 block">Foto Produk</Label>
                <div className="grid grid-cols-4 gap-4">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                      <img src={img} alt={`Product preview ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-2 right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {selectedFiles.length < 8 && (
                    <label
                      htmlFor="file-upload"
                      className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Upload</span>
                      <Input
                        id="file-upload"
                        type="file"
                        className="sr-only"
                        multiple
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </label>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Maksimal 8 foto. Format: JPG, PNG</p>
              </CardContent>
            </Card>

            {/* Product Info */}
            <Card className="border-border">
              <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nama Produk *</Label>
                  <Input
                    id="name"
                    placeholder="Contoh: Nasi Goreng Special"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Deskripsi Produk *</Label>
                  <Textarea
                    id="description"
                    placeholder="Jelaskan detail produk Anda..."
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Harga (Rp) *</Label>
                    <Input
                      id="price"
                      type="number"
                      placeholder="18000"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stock">Stok *</Label>
                    <Input
                      id="stock"
                      type="number"
                      placeholder="50"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Kategori *</Label>
                  <Input
                    id="category"
                    placeholder="Makanan & Minuman"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  />
                </div>
              </CardContent>
            </Card>

            {/* Promotion */}
            <Card className="border-border">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="isPromo" className="text-base font-bold">Aktifkan Promo</Label>
                    <p className="text-sm text-muted-foreground">Berikan diskon untuk produk ini</p>
                  </div>
                  <Switch
                    id="isPromo"
                    checked={isPromo}
                    onCheckedChange={(checked) => {
                      setIsPromo(checked);
                      if (!checked) {
                        setFormData({ ...formData, promo_price: "" });
                      }
                    }}
                  />
                </div>

                {isPromo && (
                  <div className="space-y-2">
                    <Label htmlFor="promo_price">Harga Promo (Rp)</Label>
                    <Input
                      id="promo_price"
                      type="number"
                      placeholder="15000"
                      value={formData.promo_price}
                      onChange={(e) => setFormData({ ...formData, promo_price: e.target.value })}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <div>
                    <Label htmlFor="isFeatured" className="text-base font-bold">Produk Unggulan</Label>
                    <p className="text-sm text-muted-foreground">Tampilkan sebagai produk terbaru</p>
                  </div>
                  <Switch
                    id="isFeatured"
                    checked={formData.isFeatured}
                    onCheckedChange={(checked) => setFormData({ ...formData, isFeatured: checked })}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Submit Buttons */}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => navigate(-1)}
              >
                Batal
              </Button>
              <Button type="submit" className="flex-1" disabled={loading}>
                {loading ? 'Menyimpan...' : (isEdit ? "Simpan Perubahan" : "Tambah Produk")}
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default SellerProductForm;
