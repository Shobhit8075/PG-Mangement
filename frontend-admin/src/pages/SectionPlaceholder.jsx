import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const SectionPlaceholder = ({ title, description }) => (
  <div className="px-4 pt-5 lg:px-0 lg:pt-0">
    <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1.5 text-sm text-slate-500">{description}</p>
      <Link
        to="/"
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#163f2c] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#113323]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
    </div>
  </div>
);

export default SectionPlaceholder;
