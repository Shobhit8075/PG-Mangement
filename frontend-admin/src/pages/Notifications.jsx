import { useEffect, useState } from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Skeleton from '../components/Skeleton';
import { useLanguage } from '../context/languageStore';

const Notifications = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await api.get('/owner/dashboard/notifications');
        if (!active) return;
        setNotifications(res.data?.data?.notifications || []);
        await api.patch('/owner/dashboard/notifications/read');
      } catch {
        if (active) setError(t('Unable to load notifications.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadNotifications();
    return () => { active = false; };
  }, [t]);

  return (
    <div className="space-y-4 p-4 pb-8">
      <div className="flex items-center gap-3 px-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Bell className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{t('Notifications')}</h1>
          <p className="mt-0.5 text-xs text-slate-500">{t('Your latest account updates.')}</p>
        </div>
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="divide-y divide-slate-100 p-4" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <Skeleton className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t('No notifications yet.')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.route && navigate(item.route)}
                className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-indigo-50/50"
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.unread ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">{item.message}</span>
                  {item.createdAt && (
                    <span className="mt-1.5 block text-[10px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  )}
                </span>
                {item.route && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Notifications;
