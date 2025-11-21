import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Camera, Terminal, Trash2 } from "lucide-react"; // Import Trash2 icon
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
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

const ProfileEdit = () => {
  const navigate = useNavigate();
  const { user, token, login, logout } = useAuth(); // Get login and logout function
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    avatar: user?.avatar || "/placeholder.svg",
  });
  const [loading, setLoading] = useState(false);
  const [deletePassword, setDeletePassword] = useState(""); // State for delete password

  useEffect(() => {
    if (!user) {
      navigate('/auth'); // Redirect if not logged in
    } else {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        avatar: user.avatar || "/placeholder.svg",
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to update profile.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: formData.name, email: formData.email }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile.');
      }

      login(data.user, token); // Assuming data.user contains the updated user object

      toast({
        title: "Success",
        description: "Profil berhasil diperbarui.",
      });
      navigate("/profile");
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

  const handleDeleteAccount = async () => {
    if (!user || !token) {
      toast({
        title: "Error",
        description: "Authentication required to delete account.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/user`, {
        method: 'DELETE',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword: deletePassword }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete account.');
      }

      toast({
        title: "Success",
        description: "Akun berhasil dihapus.",
      });
      logout(); // Log out the user after successful deletion
      navigate("/"); // Redirect to home page
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setDeletePassword(""); // Clear password field
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen pb-20 bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Authentication Required</AlertTitle>
            <AlertDescription>
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to edit your profile.
            </AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Edit Profil</h1>
          <p className="text-muted-foreground">Perbarui informasi profil Anda</p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card className="border-border mb-6">
            <CardContent className="p-6">
              {/* Avatar */}
              <div className="flex flex-col items-center mb-6">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-muted border-4 border-primary/20">
                    <img src={formData.avatar} alt={formData.name} className="w-full h-full object-cover" />
                  </div>
                  <button
                    type="button"
                    className="absolute bottom-0 right-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
                  >
                    <Camera className="h-4 w-4 text-primary-foreground" />
                  </button>
                </div>
                <p className="text-sm text-muted-foreground mt-2">Klik ikon kamera untuk mengubah foto</p>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nama Lengkap</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>

                {/* <div className="space-y-2">
                  <Label htmlFor="phone">Nomor Telepon</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div> */}
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)} disabled={loading}>
              Batal
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>

        {/* Delete Account Section */}
        <Card className="border-border mt-6">
          <CardContent className="p-6">
            <h3 className="font-bold text-lg mb-4 text-destructive">Hapus Akun</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Menghapus akun Anda akan menghapus semua data Anda secara permanen, termasuk toko, produk, dan pesanan. Tindakan ini tidak dapat dibatalkan.
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="gap-2" disabled={loading}>
                  <Trash2 className="h-4 w-4" />
                  Hapus Akun Saya
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Apakah Anda yakin ingin menghapus akun Anda?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tindakan ini tidak dapat dibatalkan. Ini akan menghapus akun Anda dan semua data terkait secara permanen.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="delete-password">Masukkan kata sandi Anda untuk mengonfirmasi</Label>
                  <Input
                    id="delete-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Kata sandi Anda"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteAccount} disabled={loading || deletePassword.length === 0}>
                    {loading ? "Menghapus..." : "Hapus Akun"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default ProfileEdit;
