import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import EventDetailsPage from "./pages/EventDetailsPage";
import RegisterPage from "./pages/RegisterPage";
import AllEventsPage from "./pages/AllEventsPage";

import AdminDashboard from "./pages/AdminDashboard";
import { AuthProvider } from "./auth/AuthProvider";
import ProtectedRoute from "./auth/ProtectedRoute";
import "./App.css";
import AdminHome from "./pages/admin/AdminHome";
import CreateEventPage from "./pages/admin/CreateEventPage";
import EventListView from "./pages/admin/EventListView";
import ManageUsers from "./pages/admin/ManageUsers";
import ViewRegistrations from "./pages/admin/ViewRegistrations";

const queryClient = new QueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/events" element={<AllEventsPage />} />
              <Route path="/events/:id" element={<EventDetailsPage />} />
              <Route path="/register/:id" element={<RegisterPage />} />

              <Route 
                path="/admin-dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminHome />} />
                <Route path="events" element={<Navigate to="list" replace />} />
                <Route path="events/list" element={<EventListView />} />
                <Route path="events/create" element={<CreateEventPage />} />
                <Route path="users" element={<ManageUsers />} />
                <Route path="registrations" element={<ViewRegistrations />} />
              </Route>
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
export default App;