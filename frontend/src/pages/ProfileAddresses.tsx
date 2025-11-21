import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Plus, Edit, Trash2, Star, Terminal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface Address {
  id: number;
  user_id: number;
  label: string;
  recipient_name: string;
  phone_number: string;
  street_address: string;
  city: string;
  postal_code: string;
  is_default: number; // 0 or 1
  created_at: string;
}

const ProfileAddresses = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const API_URL = "http://localhost:3001";

  const fetchAddresses = async () => {
    if (!user || !token) {
      setLoading(false);
      setError("Authentication required to view addresses.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/addresses`, {
        headers: {
          'Authorization': token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch addresses.');
      }
      setAddresses(data.data);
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

  useEffect(() => {
    fetchAddresses();
  }, [user, token]);

  const handleDelete = async (id: number) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_URL}/api/addresses/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete address.');
      }
      toast({ title: "Success", description: "Alamat berhasil dihapus." });
      fetchAddresses(); // Re-fetch addresses to update the list
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleSetDefault = async (id: number) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_URL}/api/addresses/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token,
        },
        body: JSON.stringify({ is_default: 1 }), // Only update is_default
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to set default address.');
      }
      toast({ title: "Success", description: "Alamat default berhasil diubah." });
      fetchAddresses(); // Re-fetch addresses to update the list
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleEditClick = (address: Address) => {
    setEditingAddress(address);
    setShowAddressForm(true);
  };

  const AddressForm = ({ addressToEdit, onClose }: { addressToEdit: Address | null, onClose: () => void }) => {
    const [formData, setFormData] = useState({
      label: addressToEdit?.label || "",
      recipient_name: addressToEdit?.recipient_name || "",
      phone_number: addressToEdit?.phone_number || "",
      street_address: addressToEdit?.street_address || "",
      city: addressToEdit?.city || "",
      postal_code: addressToEdit?.postal_code || "",
      is_default: addressToEdit?.is_default === 1,
    });
    const [formLoading, setFormLoading] = useState(false);

    const handleFormSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!user || !token) return;

      setFormLoading(true);
      try {
        const method = addressToEdit ? 'PUT' : 'POST';
        const url = addressToEdit ? `${API_URL}/api/addresses/${addressToEdit.id}` : `${API_URL}/api/addresses`;
        
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token,
          },
          body: JSON.stringify({ ...formData, is_default: formData.is_default ? 1 : 0 }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to save address.');
        }
        toast({ title: "Success", description: `Alamat berhasil ${addressToEdit ? 'diperbarui' : 'ditambahkan'}.` });
        fetchAddresses(); // Re-fetch addresses
        onClose();
      } catch (err: any) {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      } finally {
        setFormLoading(false);
      }
    };

    return (
      <Card className="border-border mb-6">
        <CardContent className="p-6">
          <h2 className="text-xl font-bold mb-4">{addressToEdit ? "Edit Alamat" : "Tambah Alamat Baru"}</h2>
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <Label htmlFor="label">Label Alamat (contoh: Rumah, Kantor)</Label>
              <Input id="label" value={formData.label} onChange={(e) => setFormData({ ...formData, label: e.target.value })} required disabled={formLoading} />
            </div>
            <div>
              <Label htmlFor="recipient_name">Nama Penerima</Label>
              <Input id="recipient_name" value={formData.recipient_name} onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })} required disabled={formLoading} />
            </div>
            <div>
              <Label htmlFor="phone_number">Nomor Telepon</Label>
              <Input id="phone_number" value={formData.phone_number} onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })} required disabled={formLoading} />
            </div>
            <div>
              <Label htmlFor="street_address">Alamat Jalan</Label>
              <Input id="street_address" value={formData.street_address} onChange={(e) => setFormData({ ...formData, street_address: e.target.value })} required disabled={formLoading} />
            </div>
            <div>
              <Label htmlFor="city">Kota</Label>
              <Input id="city" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} required disabled={formLoading} />
            </div>
            <div>
              <Label htmlFor="postal_code">Kode Pos</Label>
              <Input id="postal_code" value={formData.postal_code} onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })} required disabled={formLoading} />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_default"
                checked={formData.is_default}
                onCheckedChange={(checked) => setFormData({ ...formData, is_default: checked })}
                disabled={formLoading}
              />
              <Label htmlFor="is_default">Jadikan Alamat Utama</Label>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={formLoading}>Batal</Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? "Menyimpan..." : "Simpan Alamat"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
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
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to manage your addresses.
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

      <main className="container mx-auto px-4 py-6 max-w-3xl">
        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
          &larr; Kembali
        </Button>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Alamat Saya</h1>
          <p className="text-muted-foreground">Kelola alamat pengiriman Anda</p>
        </div>

        <Button className="w-full mb-6 gap-2" onClick={() => { setEditingAddress(null); setShowAddressForm(true); }}>
          <Plus className="h-5 w-5" />
          Tambah Alamat Baru
        </Button>

        {showAddressForm && (
          <AddressForm
            addressToEdit={editingAddress}
            onClose={() => setShowAddressForm(false)}
          />
        )}

        {loading ? (
          <p>Loading addresses...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : addresses.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-12 text-center">
              <MapPin className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Anda belum memiliki alamat tersimpan.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {addresses.map((address) => (
              <Card key={address.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold">{address.label}</span>
                        {address.is_default === 1 && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded flex items-center gap-1">
                            <Star className="h-3 w-3 fill-primary" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-foreground mb-1">{address.recipient_name}</p>
                      <p className="text-sm text-muted-foreground mb-1">{address.phone_number}</p>
                      <p className="text-sm text-muted-foreground">{`${address.street_address}, ${address.city}, ${address.postal_code}`}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => handleEditClick(address)}
                    >
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                    {address.is_default === 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-2"
                        onClick={() => handleSetDefault(address.id)}
                      >
                        <Star className="h-4 w-4" />
                        Jadikan Default
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(address.id)}
                      disabled={address.is_default === 1}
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

      <BottomNav />
    </div>
  );
};

export default ProfileAddresses;
