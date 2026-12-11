
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNavbar from "../components/BottomNavbar";

const AdminLayout = () => {
  const location = useLocation();

  const pageName =
    location.pathname === "/"
      ? "Dashboard"
      : location.pathname
          .split("/")
          .filter(Boolean)
          .pop()
          .replaceAll("-", " ")
          .replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className="min-h-screen bg-slate-50 pb-20">

      <Navbar />

      <main className="mx-auto max-w-7xl p-4 sm:p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            {pageName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your StayEase platform.
          </p>
        </div>

        <Outlet />
      </main>

      <BottomNavbar />

    </div>
  );
};

export default AdminLayout;
