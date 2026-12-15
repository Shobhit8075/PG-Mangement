import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Home from './pages/Home';
import ManagePG from './pages/ManagePG';
import PGDetails from './pages/PGDetails';
import PGRooms from './pages/PGRooms';
import Rooms from './pages/Rooms';
import Applications from './pages/Applications';
import Ledger from './pages/Ledger';
import PublicApplication from './pages/PublicApplication';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import { useLanguage } from './context/languageStore';

const AuthGate = ({ requireAuth }) => {
  const { admin, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-500">
        {t('Loading StayEase Owner...')}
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
        {/* Public PG Application Form (accessible without owner login) */}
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
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/ledger" element={<Ledger />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
