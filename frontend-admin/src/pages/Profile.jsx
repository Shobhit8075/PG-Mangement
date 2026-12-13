import { LogOut, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const Profile = () => {
  const { admin, logout } = useAuth();

  return (
    <div className="mx-auto max-w-lg px-4 pt-5 lg:px-0 lg:pt-0">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4 border-b border-stone-100 pb-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#163f2c] text-xl font-bold text-[#e2ad49]">
            {admin?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{admin?.name}</h1>
            <p className="text-xs font-medium text-emerald-800">PG Admin Account</p>
          </div>
        </div>

        <dl className="mt-5 space-y-3.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-slate-500">
              <Mail className="h-4 w-4" /> Email
            </dt>
            <dd className="font-medium text-slate-800">{admin?.email}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-slate-500">
              <Phone className="h-4 w-4" /> Phone
            </dt>
            <dd className="font-medium text-slate-800">{admin?.phone}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-slate-500">
              <ShieldCheck className="h-4 w-4" /> PG Code
            </dt>
            <dd className="font-medium text-slate-800">{admin?.publicCode}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={logout}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#163f2c] text-sm font-semibold text-white transition hover:bg-[#113323]"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Profile;
