
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  CreditCard,
  Menu
} from "lucide-react";

const items = [
  { name: "Home", path: "/", icon: LayoutDashboard },
  { name: "Owners", path: "/owners", icon: Users },
  { name: "PGs", path: "/pg-management", icon: Building2 },
  { name: "Plans", path: "/plans", icon: CreditCard },
  { name: "More", path: "/more", icon: Menu },
];

const BottomNavbar = () => {
  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-xl items-center justify-around">

        {items.map(item => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition ${
                  isActive
                    ? "text-indigo-600"
                    : "text-slate-500"
                }`
              }
            >
              <Icon size={21} />
              {item.name}
            </NavLink>
          );
        })}

      </div>
    </nav>
  );
};

export default BottomNavbar;
