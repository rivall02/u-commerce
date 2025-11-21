import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Terminal, Trash2 } from "lucide-react"; // Import Trash2 icon
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"; // Import AlertDialog components

interface Shop {
  id: number;
  name: string;
  logo_image_url: string;
  banner_image_url: string;
  location: string;
  category: string;
  description: string;
  rating: number;
}

const SellerSettings = () => {
  const navigate = useNavigate();
  const { user, token, login, logout } = useAuth(); // Get login and logout function
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [shopData, setShopData] = useState({
    name: "",
    description: "",
    category: "",
    location: "",
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [selectedBannerFile, setSelectedBannerFile] = useState<File | null>(null);
  const [accountData, setAccountData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [loading, setLoading] = useState(true);
  const [submittingShop, setSubmittingShop] = useState(false);
  const [submittingAccount, setSubmittingAccount] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [deletePassword, setDeletePassword] = useState(""); // State for delete password

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    } else {
      setSelectedLogoFile(null);
      setLogoPreview(null);
    }
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    } else {
      setSelectedBannerFile(null);
      setBannerPreview(null);
    }
  };

  useEffect(() => {
    const fetchShopData = async () => {
      if (!user || !token || user.role !== 'seller') {
        navigate('/'); // Redirect if not seller
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/api/shops/${user.id}`); // Assuming shop ID is user ID
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch shop data.');
        }
        setShopData({
          name: data.data.name || "",
          description: data.data.description || "",
          category: data.data.category || "",
          location: data.data.location || "",
        });
        setLogoPreview(data.data.logo_image_url ? `${API_URL}${data.data.logo_image_url}` : null);
        setBannerPreview(data.data.banner_image_url ? `${API_URL}${data.data.banner_image_url}` : null);
        setAccountData(prev => ({ ...prev, name: user.name, email: user.email }));
      } catch (err: any) {
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    fetchShopData();
  }, [user, token, navigate]);

  const handleShopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token || user.role !== 'seller') return;

    setSubmittingShop(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', shopData.name);
      formDataToSend.append('description', shopData.description);
      formDataToSend.append('category', shopData.category);
      formDataToSend.append('location', shopData.location);
      if (selectedLogoFile) {
        formDataToSend.append('logo', selectedLogoFile);
      }
      if (selectedBannerFile) {
        formDataToSend.append('banner', selectedBannerFile);
      }

      const response = await fetch(`${API_URL}/api/shops/${user.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': token,
          // 'Content-Type': 'multipart/form-data' is automatically set by fetch when sending FormData
        },
        body: formDataToSend,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update shop settings.');
      }
      toast({ title: "Success", description: "Pengaturan toko berhasil diperbarui." });
      // Update previews with new URLs from backend response
      if (data.logo_image_url) {
        setLogoPreview(`${API_URL}${data.logo_image_url}`);
      }
      if (data.banner_image_url) {
        setBannerPreview(`${API_URL}${data.banner_image_url}`);
      }
      // Clear selected files after successful upload
      setSelectedLogoFile(null);
      setSelectedBannerFile(null);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingShop(false);
    }
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) return;

    setSubmittingAccount(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ name: accountData.name, email: accountData.email }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update account settings.');
      }
      login(token, { ...user, name: data.user.name, email: data.user.email }); // Update context
      toast({ title: "Success", description: "Pengaturan akun berhasil diperbarui." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingAccount(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) return;
    if (accountData.newPassword !== accountData.confirmNewPassword) {
      toast({ title: "Error", description: "Kata sandi baru tidak cocok.", variant: "destructive" });
      return;
    }
    if (accountData.newPassword.length < 8) {
      toast({ title: "Error", description: "Kata sandi baru minimal 8 karakter.", variant: "destructive" });
      return;
    }

    setSubmittingPassword(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ currentPassword: accountData.currentPassword, newPassword: accountData.newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to change password.');
      }
      toast({ title: "Success", description: "Kata sandi berhasil diubah." });
      setAccountData(prev => ({ ...prev, currentPassword: "", newPassword: "", confirmNewPassword: "" })); // Clear password fields
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleDeleteShop = async () => {
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to delete shop.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingShop(true); // Use submittingShop for loading state
    try {
      const response = await fetch(`${API_URL}/api/seller/shop`, {
        method: 'DELETE',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword: deletePassword }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete shop.');
      }

      toast({
        title: "Success",
        description: "Toko berhasil dihapus.",
      });
      logout(); // Log out the user after successful shop deletion
      navigate("/"); // Redirect to home page
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmittingShop(false);
      setDeletePassword(""); // Clear password field
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-12">
        <Navbar />
        <main className="container mx-auto px-4 py-6 max-w-4xl">
          <p>Loading seller settings...</p>
        </main>
      </div>
    );
  }

  if (!user || user.role !== 'seller') {
    return (
      <div className="min-h-screen bg-background pb-12">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Unauthorized</AlertTitle>
            <AlertDescription>
              You must be logged in as a seller to access this page.
            </AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
          &larr; Kembali
        </Button>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Pengaturan Toko & Akun</h1>
          <p className="text-muted-foreground">Kelola informasi toko dan detail akun Anda</p>
        </div>

        {/* Shop Settings */}
        <form onSubmit={handleShopSubmit}>
          <Card className="border-border mb-6">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-lg mb-4">Pengaturan Toko</h3>
              
              {/* Shop Banner */}
              <div className="space-y-2">
                <Label htmlFor="banner_image">Foto Sampul Toko</Label>
                <Input
                  id="banner_image"
                  type="file"
                  accept="image/*"
                  onChange={handleBannerFileChange}
                  disabled={submittingShop}
                />
                {bannerPreview && (
                  <img src={bannerPreview} alt="Shop Banner Preview" className="mt-2 w-full h-32 object-cover rounded-md" />
                )}
              </div>

              {/* Shop Logo */}
              <div className="space-y-2">
                <Label htmlFor="logo_image">Logo Toko</Label>
                <Input
                  id="logo_image"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  disabled={submittingShop}
                />
                {logoPreview && (
                  <img src={logoPreview} alt="Shop Logo Preview" className="mt-2 w-16 h-16 object-cover rounded-full" />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="shopName">Nama Toko *</Label>
                <Input
                  id="shopName"
                  value={shopData.name}
                  onChange={(e) => setShopData({ ...shopData, name: e.target.value })}
                  required
                  disabled={submittingShop}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Deskripsi Toko *</Label>
                <Textarea
                  id="description"
                  rows={3}
                  value={shopData.description}
                  onChange={(e) => setShopData({ ...shopData, description: e.target.value })}
                  required
                  disabled={submittingShop}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Kategori *</Label>
                  <Input
                    id="category"
                    value={shopData.category}
                    onChange={(e) => setShopData({ ...shopData, category: e.target.value })}
                    required
                    disabled={submittingShop}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Lokasi *</Label>
                  <Input
                    id="location"
                    value={shopData.location}
                    onChange={(e) => setShopData({ ...shopData, location: e.target.value })}
                    required
                    disabled={submittingShop}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={submittingShop}>
                {submittingShop ? "Menyimpan..." : "Simpan Pengaturan Toko"}
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* Account Settings */}
        <form onSubmit={handleAccountSubmit}>
          <Card className="border-border mb-6">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-lg mb-4">Pengaturan Akun</h3>
              <div className="space-y-2">
                <Label htmlFor="accountName">Nama Lengkap</Label>
                <Input
                  id="accountName"
                  value={accountData.name}
                  onChange={(e) => setAccountData({ ...accountData, name: e.target.value })}
                  required
                  disabled={submittingAccount}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountEmail">Email</Label>
                <Input
                  id="accountEmail"
                  type="email"
                  value={accountData.email}
                  onChange={(e) => setAccountData({ ...accountData, email: e.target.value })}
                  required
                  disabled={submittingAccount}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submittingAccount}>
                {submittingAccount ? "Menyimpan..." : "Simpan Pengaturan Akun"}
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* Change Password */}
        <form onSubmit={handlePasswordSubmit}>
          <Card className="border-border mb-6">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-lg mb-4">Ubah Kata Sandi</h3>
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Kata Sandi Saat Ini</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={accountData.currentPassword}
                  onChange={(e) => setAccountData({ ...accountData, currentPassword: e.target.value })}
                  required
                  disabled={submittingPassword}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">Kata Sandi Baru</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={accountData.newPassword}
                  onChange={(e) => setAccountData({ ...accountData, newPassword: e.target.value })}
                  required
                  disabled={submittingPassword}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmNewPassword">Konfirmasi Kata Sandi Baru</Label>
                <Input
                  id="confirmNewPassword"
                  type="password"
                  value={accountData.confirmNewPassword}
                  onChange={(e) => setAccountData({ ...accountData, confirmNewPassword: e.target.value })}
                  required
                  disabled={submittingPassword}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submittingPassword}>
                {submittingPassword ? "Mengubah..." : "Ubah Kata Sandi"}
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* Delete Shop Section */}
        <Card className="border-border mt-6">
          <CardContent className="p-6">
            <h3 className="font-bold text-lg mb-4 text-destructive">Hapus Toko</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Menghapus toko Anda akan menghapus semua produk Anda secara permanen. Tindakan ini tidak dapat dibatalkan.
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="gap-2" disabled={loading || submittingShop}>
                  <Trash2 className="h-4 w-4" />
                  Hapus Toko Saya
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Apakah Anda yakin ingin menghapus toko Anda?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tindakan ini tidak dapat dibatalkan. Ini akan menghapus toko Anda dan semua produk terkait secara permanen.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="delete-shop-password">Masukkan kata sandi Anda untuk mengonfirmasi</Label>
                  <Input
                    id="delete-shop-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Kata sandi Anda"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteShop} disabled={loading || submittingShop || deletePassword.length === 0}>
                    {submittingShop ? "Menghapus..." : "Hapus Toko"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default SellerSettings;
