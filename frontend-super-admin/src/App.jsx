import { Routes, Route, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAdmin } from "./context/adminStore";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/Dashboard";
import Owners from "./pages/Owners";
import Subscriptions from "./pages/Subscriptions";
import Payments from "./pages/Payments";
import Reports from "./pages/Reports";
import Setting from "./pages/Setting";
import Profile from "./pages/Profile";
import More from "./pages/More";
import Login from "./pages/Login";
import SupportTickets from "./pages/SupportTickets";

const App = () => {
  const { isAuthenticated, authChecking } = useAdmin();

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-xs">
          <Loader2 size={18} className="animate-spin text-indigo-600" />
          Verifying Super Admin session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/owners" element={<Owners />} />
        <Route path="/plans" element={<Navigate to="/subscriptions" replace />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Setting />} />
        <Route path="/support-tickets" element={<SupportTickets />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/more" element={<More />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;
