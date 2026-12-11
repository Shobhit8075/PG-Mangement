
import { Bell, Search } from "lucide-react";

const Navbar = () => {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">

      <div>
        <h1 className="text-xl font-bold text-indigo-600">
          StayEase
        </h1>
        <p className="text-[10px] text-slate-500">
          SUPER ADMIN
        </p>
      </div>

      <div className="flex items-center gap-3">

        <button className="rounded-full p-2 hover:bg-slate-100">
          <Search size={20} />
        </button>

        <button className="relative rounded-full p-2 hover:bg-slate-100">
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600">
          SA
        </div>

      </div>
    </header>
  );
};

export default Navbar;
