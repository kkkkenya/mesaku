import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import ScrollToTop from "@/components/ScrollToTop";
import NewsletterPopup from "@/components/NewsletterPopup";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Announcements from "./pages/Announcements.tsx";
import Gallery from "./pages/Gallery.tsx";
import Events from "./pages/Events.tsx";

const Login = lazy(() => import("./pages/Login.tsx"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout.tsx"));
const AdminQuickPost = lazy(() => import("./pages/admin/AdminQuickPost.tsx"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents.tsx"));
const AdminMerchandise = lazy(() => import("./pages/admin/AdminMerchandise.tsx"));
const AdminAnnouncements = lazy(() => import("./pages/admin/AdminAnnouncements.tsx"));
const AdminNewsletter = lazy(() => import("./pages/admin/AdminNewsletter.tsx"));
const AdminExecutives = lazy(() => import("./pages/admin/AdminExecutives.tsx"));
const AdminAssets = lazy(() => import("./pages/admin/AdminAssets.tsx"));
const AdminHelp = lazy(() => import("./pages/admin/AdminHelp.tsx"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="h-6 w-6 animate-spin text-primary" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ScrollToTop />
          <NewsletterPopup />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/events" element={<Events />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/post" replace />} />
                <Route path="post" element={<AdminQuickPost />} />
                <Route path="events" element={<AdminEvents />} />
                <Route path="merchandise" element={<AdminMerchandise />} />
                <Route path="announcements" element={<AdminAnnouncements />} />
                <Route path="newsletter" element={<AdminNewsletter />} />
                <Route path="executives" element={<AdminExecutives />} />
                <Route path="assets" element={<AdminAssets />} />
                <Route path="help" element={<AdminHelp />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
