import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Trending from "./pages/Trending";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Cart from "./pages/Cart";
import Chat from "./pages/Chat";
import Shops from "./pages/Shops";
import Services from "./pages/Services";
import Auth from "./pages/Auth";
import ProductDetail from "./pages/ProductDetail";
import CheckoutAddress from "./pages/CheckoutAddress";
import CheckoutPayment from "./pages/CheckoutPayment";
import CheckoutSummary from "./pages/CheckoutSummary";
import ProfileEdit from "./pages/ProfileEdit";
import ProfileAddresses from "./pages/ProfileAddresses";
import ProfileOrders from "./pages/ProfileOrders";
import Search from "./pages/Search";
import SellerDashboard from "./pages/seller/Dashboard";
import SellerProducts from "./pages/seller/Products";
import SellerProductForm from "./pages/seller/ProductForm";
import SellerOrders from "./pages/seller/Orders";
import SellerSettings from "./pages/seller/Settings";
import ShopDetail from "./pages/ShopDetail"; // Import ShopDetail
import ServiceDetail from "./pages/ServiceDetail"; // Import ServiceDetail
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute"; // Import ProtectedRoute

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/notifications" element={<Notifications />} />
          
          {/* Buyer-specific routes */}
          <Route element={<ProtectedRoute allowedRoles={['buyer']} />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<ProfileEdit />} />
            <Route path="/profile/addresses" element={<ProfileAddresses />} />
            <Route path="/profile/orders" element={<ProfileOrders />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout/address" element={<CheckoutAddress />} />
            <Route path="/checkout/payment" element={<CheckoutPayment />} />
            <Route path="/checkout/summary" element={<CheckoutSummary />} />
          </Route>

          {/* Seller-specific routes */}
          <Route element={<ProtectedRoute allowedRoles={['seller']} />}>
            <Route path="/seller/dashboard" element={<SellerDashboard />} />
            <Route path="/seller/products" element={<SellerProducts />} />
            <Route path="/seller/products/new" element={<SellerProductForm />} />
            <Route path="/seller/products/:id/edit" element={<SellerProductForm />} />
            <Route path="/seller/orders" element={<SellerOrders />} />
            <Route path="/seller/settings" element={<SellerSettings />} />
          </Route>

          {/* Public routes or routes accessible by both */}
          <Route path="/shops" element={<Shops />} />
          <Route path="/shops/:id" element={<ShopDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/search" element={<Search />} />
          <Route path="/chat" element={<Chat />} /> {/* Chat might be accessible by both, but content depends on role */}

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
