import { Search, ShoppingBag, MessageCircle, User, LogOut, Store } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItemCount, setCartItemCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const { user, token, logout } = useAuth();
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchCounts = async () => {
      if (!user || !token) {
        setCartItemCount(0);
        setUnreadMessages(0);
        return;
      }

      // Only fetch cart count for buyers
      if (user.role === 'buyer') {
        try {
          const cartResponse = await fetch(`${API_URL}/api/cart/count`, {
            headers: { 'Authorization': token },
          });
          const cartData = await cartResponse.json();
          if (cartResponse.ok) {
            setCartItemCount(cartData.count);
          } else {
            console.error("Failed to fetch cart count:", cartData.message);
            setCartItemCount(0);
          }
        } catch (error) {
          console.error("Error fetching cart count:", error);
          setCartItemCount(0);
        }
      } else {
        setCartItemCount(0); // Clear cart count for sellers
      }

      // Fetch unread messages count (can be for both roles if chat is universal)
      // For now, let's assume chat is buyer-centric or not role-specific for unread count
      try {
        const notificationsResponse = await fetch(`${API_URL}/api/notifications/unread-count`, {
          headers: { 'Authorization': token },
        });
        const notificationsData = await notificationsResponse.json();
        if (notificationsResponse.ok) {
          setUnreadMessages(notificationsData.count);
        } else {
          console.error("Failed to fetch unread messages count:", notificationsData.message);
          setUnreadMessages(0);
        }
      } catch (error) {
        console.error("Error fetching counts:", error);
        setUnreadMessages(0);
      }
    };

    fetchCounts();
  }, [user, token]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?query=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-card shadow-soft border-b border-border">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          {/* Logo */}
          <Link to={user?.role === 'seller' ? '/seller/dashboard' : '/'} className="flex items-center gap-2 flex-shrink-0">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-xl font-bold text-primary-foreground">U</span>
            </div>
            <span className="text-xl font-bold text-foreground hidden sm:block">
              U-Commerce
            </span>
          </Link>

          {/* Search Bar (Only for buyers) */}
          {user?.role !== 'seller' && (
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Cari barang, jasa, atau toko..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full bg-background border-border focus:ring-2 focus:ring-primary"
                />
              </div>
            </form>
          )}

          {/* Action Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Cart (Only for buyers) */}
            {user?.role !== 'seller' && (
              <Link
                to="/cart"
                className="relative p-2 hover:bg-accent rounded-lg transition-colors"
              >
                <ShoppingBag className="h-6 w-6 text-foreground" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-primary text-primary-foreground text-xs">
                    {cartItemCount}
                  </Badge>
                )}
              </Link>
            )}

            {/* Messages (Only for buyers, or if chat is universal) */}
            {user?.role !== 'seller' && ( // Assuming chat is buyer-centric for now
              <Link
                to="/chat"
                className="relative p-2 hover:bg-accent rounded-lg transition-colors"
              >
                <MessageCircle className="h-6 w-6 text-foreground" />
                {unreadMessages > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-destructive text-destructive-foreground text-xs">
                    {unreadMessages}
                  </Badge>
                )}
              </Link>
            )}

            {/* Profile/Auth */}
            {user ? (
              <>
                {user.role === 'buyer' && (
                  <Link
                    to="/profile"
                    className="p-2 hover:bg-accent rounded-lg transition-colors hidden sm:flex items-center gap-1"
                  >
                    <User className="h-6 w-6 text-foreground" />
                    <span className="text-sm font-medium text-foreground hidden md:block">{user.name || user.email}</span>
                  </Link>
                )}
                {user.role === 'seller' && (
                  <Link
                    to="/seller/dashboard"
                    className="p-2 hover:bg-accent rounded-lg transition-colors hidden sm:flex items-center gap-1"
                  >
                    <Store className="h-6 w-6 text-foreground" />
                    <span className="text-sm font-medium text-foreground hidden md:block">{user.name || user.email}</span>
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-accent rounded-lg transition-colors hidden sm:block"
                  title="Logout"
                >
                  <LogOut className="h-6 w-6 text-foreground" />
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="p-2 hover:bg-accent rounded-lg transition-colors hidden sm:block"
              >
                <User className="h-6 w-6 text-foreground" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
