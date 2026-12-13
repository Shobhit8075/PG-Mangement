import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Home from './pages/Home';
import ManagePG from './pages/ManagePG';
import PGDetails from './pages/PGDetails';
import PGRooms from './pages/PGRooms';
import PublicApplication from './pages/PublicApplication';
import Profile from './pages/Profile';
import SectionPlaceholder from './pages/SectionPlaceholder';

const AuthGate = ({ requireAuth }) => {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6F0] text-sm text-[#68756D]">
        Loading...
      </div>
    );
  }

  if (requireAuth) {
    return admin ? <Outlet /> : <Navigate to="/login" replace />;
  }

  return admin ? <Navigate to="/" replace /> : <Outlet />;
};

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        {/* Public PG Application Form (accessible without admin login) */}
        <Route path="/apply/:slug" element={<PublicApplication />} />

        <Route element={<AuthGate requireAuth={false} />}>
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<AuthGate requireAuth />}>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/properties" element={<ManagePG />} />
            <Route path="/pg-management" element={<ManagePG />} />
            <Route path="/pgs/:idOrSlug" element={<PGDetails />} />
            <Route path="/pgs/:idOrSlug/rooms" element={<PGRooms />} />
            <Route
              path="/ledger"
              element={
                <SectionPlaceholder
                  title="Ledger & Payments"
                  description="Yahan rent collection, pending dues, aur payment history manage hogi."
                />
              }
            />
            <Route
              path="/rooms"
              element={
                <SectionPlaceholder
                  title="Room & Bed Management"
                  description="Rooms, beds availability, aur monthly rent setup yahan manage hoga."
                />
              }
            />
            <Route
              path="/applications"
              element={
                <SectionPlaceholder
                  title="Applications"
                  description="Pending tenant requests approve ya reject karne ka section."
                />
              }
            />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
