
import { Routes, Route } from "react-router-dom";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/Dashboard";
import Owners from "./pages/Owners";
import PgManagement from "./pages/PgManagement";
import Subscriptions from "./pages/Subscriptions";
import Setting from "./pages/Setting";




const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/owners" element={<Owners />} />
        <Route path="/pg-management" element={<PgManagement />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        {/* <Route path="/plans" element={<Plans />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/reports" element={<Reports />} /> */}
        <Route path="/settings" element={<Setting />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
