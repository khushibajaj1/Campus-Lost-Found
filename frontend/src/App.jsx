import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/guards';
import PublicLayout from './layouts/PublicLayout';
import AppLayout, { AdaptiveLayout } from './layouts/AppLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Browse from './pages/Browse';
import ItemDetails from './pages/ItemDetails';
import EditItem from './pages/EditItem';
import { ReportLost, ReportFound } from './pages/ReportItem';
import MyListings from './pages/MyListings';
import MyClaims from './pages/MyClaims';
import ClaimReview from './pages/ClaimReview';
import ClaimDetail from './pages/ClaimDetail';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminListings from './pages/admin/AdminListings';
import AdminClaims from './pages/admin/AdminClaims';
import AdminUsers from './pages/admin/AdminUsers';
import AdminReports from './pages/admin/AdminReports';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<PublicLayout />}><Route path="/" element={<Landing />} /></Route>
      </Route>

      {/* Public pages; the shell adapts to whether you are logged in */}
      <Route element={<AdaptiveLayout />}>
        <Route path="/browse" element={<Browse />} />
        <Route path="/items/:id" element={<ItemDetails />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/report/lost" element={<ReportLost />} />
          <Route path="/report/found" element={<ReportFound />} />
          <Route path="/items/:id/edit" element={<EditItem />} />
          <Route path="/my-listings" element={<MyListings />} />
          <Route path="/my-claims" element={<MyClaims />} />
          <Route path="/listings/:id/claims" element={<ClaimReview />} />
          <Route path="/claims/:id" element={<ClaimDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route element={<AppLayout admin />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/listings" element={<AdminListings />} />
          <Route path="/admin/claims" element={<AdminClaims />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/reports" element={<AdminReports />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
