import { Bell, Package, CheckCircle, Truck, Terminal } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

// Define types for data that will eventually come from API
interface Notification {
  id: string;
  icon: React.ElementType;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: string;
}

const Notifications = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();
  const API_URL = "http://localhost:3001";

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user || !token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Placeholder for API call to fetch notifications
        // const response = await fetch(`${API_URL}/api/notifications`, {
        //   headers: { 'Authorization': token },
        // });
        // const data = await response.json();
        // if (!response.ok) {
        //   throw new Error(data.message || 'Failed to fetch notifications.');
        // }
        // setNotifications(data.data);
        setNotifications([]); // No dummy data, start empty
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

    fetchNotifications();
  }, [user, token]);

  const getIconColor = (type: string) => {
    switch (type) {
      case "success":
        return "text-green-500";
      case "info":
        return "text-blue-500";
      case "promo":
        return "text-primary";
      default:
        return "text-foreground";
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
              Please <Button variant="link" onClick={() => navigate('/auth')}>log in</Button> to view your notifications.
            </AlertDescription>
          </Alert>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Bell className="h-6 w-6 text-foreground" />
          <h1 className="text-2xl font-bold text-foreground">Notifikasi</h1>
          {/* <Badge variant="destructive" className="ml-auto">
            2 Baru
          </Badge> */}
        </div>

        {loading ? (
          <p>Loading notifications...</p>
        ) : error ? (
          <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {notifications.length > 0 ? (
              notifications.map((notification) => {
                const Icon = notification.icon;
                return (
                  <Card
                    key={notification.id}
                    className={`border-border ${
                      !notification.read ? "bg-primary/5 border-primary/20" : ""
                    }`}
                  >
                    <CardContent className="p-4">
                      <div className="flex gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            !notification.read ? "bg-primary/20" : "bg-muted"
                          }`}
                        >
                          <Icon className={`h-5 w-5 ${getIconColor(notification.type)}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-sm">
                              {notification.title}
                            </h3>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {notification.time}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <div className="text-center py-12">
                <Bell className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Tidak ada notifikasi.</p>
              </div>
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default Notifications;
