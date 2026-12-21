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
import EditProfile from './pages/EditProfile';
import Notifications from './pages/Notifications';
import Skeleton from './components/Skeleton';
import Subscription from './pages/Subscription';
import HelpSupport from './pages/HelpSupport';

const AuthGate = ({ requireAuth }) => {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading account"
        aria-busy="true"
        className="min-h-screen bg-slate-100"
      >
        <div className="mx-auto min-h-screen w-full max-w-[440px] bg-slate-50 p-4 shadow-xl sm:border-x sm:border-slate-200">
          <div className="flex h-12 items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2 w-16" />
            </div>
          </div>
          <div className="mt-8 space-y-4">
            <Skeleton className="h-4 w-36" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <Skeleton className="h-8 w-8 rounded-xl" />
                  <Skeleton className="mt-4 h-5 w-20" />
                  <Skeleton className="mt-2 h-3 w-24" />
                </div>
              ))}
            </div>
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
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
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path="/support" element={<HelpSupport />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
