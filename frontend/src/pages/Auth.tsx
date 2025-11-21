import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAuth } from "@/context/AuthContext";
import { ShoppingBag, Store, Terminal } from "lucide-react";
import jwt_decode, { jwtDecode } from "jwt-decode"; // Import jwt-decode

const Auth = () => {
  const navigate = useNavigate();
  const { login } = useAuth(); // Use the login function from context
  const [isLogin, setIsLogin] = useState(true);
  const [userType, setUserType] = useState<"buyer" | "seller">("buyer");

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI State
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const API_URL = "http://localhost:3001";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (isLogin) {
      // Login logic
      try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to log in.');
        }

        // Update auth context and navigate
        login(data.token);
        
        // Decode token to get user info, including ID and role
        const decodedToken: any = jwtDecode(data.token); // Use jwtDecode
        const userId = decodedToken.id;
        const userRole = decodedToken.role;

        if (userRole === "seller") {
          // Check if seller has a shop
          try {
            const shopResponse = await fetch(`${API_URL}/api/shops/${userId}`, {
              headers: {
                'Authorization': data.token,
              },
            });
            if (shopResponse.status === 404) {
              // Seller does not have a shop, redirect to settings to create one
              navigate("/seller/settings");
            } else if (shopResponse.ok) {
              // Seller has a shop, redirect to dashboard
              navigate("/seller/dashboard");
            } else {
              // Other error fetching shop, still redirect to settings for now
              navigate("/seller/settings");
            }
          } catch (shopErr) {
            console.error("Error checking seller shop:", shopErr);
            navigate("/seller/settings"); // Redirect to settings on error
          }
        } else {
          navigate("/");
        }

      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      // Registration logic
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name, email, password, role: userType }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to register.');
        }

        // --- Start Automatic Login and Redirection after Registration ---
        // Automatically log in the user after successful registration
        const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        });

        const loginData = await loginResponse.json();

        if (!loginResponse.ok) {
          throw new Error(loginData.message || 'Failed to auto-login after registration.');
        }

        login(loginData.token); // Update auth context

        const decodedToken: any = jwtDecode(loginData.token);
        const userId = decodedToken.id;
        const userRole = decodedToken.role;

        if (userRole === "seller") {
          try {
            const shopResponse = await fetch(`${API_URL}/api/shops/${userId}`, {
              headers: {
                'Authorization': loginData.token,
              },
            });
            if (shopResponse.status === 404) {
              navigate("/seller/settings");
            } else if (shopResponse.ok) {
              navigate("/seller/dashboard");
            } else {
              navigate("/seller/settings");
            }
          } catch (shopErr) {
            console.error("Error checking seller shop after registration:", shopErr);
            navigate("/seller/settings");
          }
        } else {
          navigate("/");
        }
        // --- End Automatic Login and Redirection after Registration ---

        // Clear form (no need to switch to login tab explicitly, as we're logging in)
        setName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');

      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-white to-yellow-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-border shadow-soft">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-3xl font-bold text-primary-foreground">U</span>
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">U-Commerce</CardTitle>
          <CardDescription>Marketplace Kampus Terpercaya</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={userType} onValueChange={(v) => setUserType(v as "buyer" | "seller")} className="mb-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="buyer" className="gap-2">
                <ShoppingBag className="h-4 w-4" />
                Pembeli
              </TabsTrigger>
              <TabsTrigger value="seller" className="gap-2">
                <Store className="h-4 w-4" />
                Penjual
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <Terminal className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Nama Lengkap</Label>
                <Input id="name" placeholder="Ahmad Rizki" required value={name} onChange={e => setName(e.target.value)} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="email@student.ac.id" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
                <Input id="confirmPassword" type="password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Memproses...' : (isLogin ? "Masuk" : "Daftar")}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            <span className="text-muted-foreground">
              {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}
            </span>{" "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(''); // Clear error on tab switch
              }}
              className="text-primary font-medium hover:underline"
            >
              {isLogin ? "Daftar sekarang" : "Masuk"}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
