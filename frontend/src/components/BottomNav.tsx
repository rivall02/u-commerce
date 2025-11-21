import { Home, TrendingUp, Bell, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

const BottomNav = () => {
  const { user, token } = useAuth();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const API_URL = "http://localhost:3001";

  useEffect(() => {
    const fetchUnreadNotifications = async () => {
      if (!user || !token) {
        setUnreadNotifications(0);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/notifications/unread-count`, {
          headers: { 'Authorization': token },
        });
        const data = await response.json();
        if (response.ok) {
          setUnreadNotifications(data.count);
        } else {
          console.error("Failed to fetch unread notifications count:", data.message);
          setUnreadNotifications(0);
        }
      } catch (error) {
        console.error("Error fetching unread notifications count:", error);
        setUnreadNotifications(0);
      }
    };

    fetchUnreadNotifications();
  }, [user, token]);

  const navItems = [
    { to: "/", icon: Home, label: "Beranda" },
    { to: "/trending", icon: TrendingUp, label: "Trending" },
    { to: "/notifications", icon: Bell, label: "Notifikasi", badge: unreadNotifications },
    { to: "/profile", icon: User, label: "Saya" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-strong">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className="flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition-colors relative"
              activeClassName="text-primary font-semibold"
            >
              <div className="relative">
                <item.icon className="h-6 w-6" />
                {item.badge && item.badge > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-4 w-4 flex items-center justify-center p-0 bg-destructive text-white text-[10px]">
                    {item.badge}
                  </Badge>
                )}
              </div>
              <span className="text-xs">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
