import { useEffect, useMemo, useState } from 'react';
import { CheckCheck, LifeBuoy, Loader2, MessageSquare, Search, Send } from 'lucide-react';
import { superAdminApi } from '../services/api';
import { useAdmin } from '../context/adminStore';
import ThemedDropdown from '../components/ThemedDropdown';

const FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];
const STATUS_STYLES = {
  Open: 'bg-indigo-50 text-indigo-700',
  'In Progress': 'bg-amber-50 text-amber-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
  Closed: 'bg-slate-100 text-slate-600',
};

const formatMessageTime = (value) => new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const formatMessageDate = (value) => {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? 'Today'
    : date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
};

const SupportTickets = () => {
  const { notifications, markNotificationRead } = useAdmin();
  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchTickets = async () => {
      try {
        const response = await superAdminApi.getSupportTickets();
        if (!active) return;
        const rows = response.data?.data || [];
        setTickets(rows);
        setSelectedId((current) => current || rows[0]?.id || '');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load support tickets.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchTickets();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshTickets = async () => {
      try {
        const response = await superAdminApi.getSupportTickets();
        if (!active) return;
        let latestTickets = response.data?.data || [];
        const activeTicket = latestTickets.find((ticket) => ticket.id === selectedId);
        if (activeTicket?.unreadForAdmin) {
          const readResponse = await superAdminApi.markSupportTicketRead(activeTicket.id);
          const readTicket = readResponse.data?.data;
          if (readTicket) latestTickets = latestTickets.map((ticket) => ticket.id === readTicket.id ? readTicket : ticket);
        }
        setTickets((current) => {
          const previousById = new Map(current.map((ticket) => [ticket.id, ticket]));
          return latestTickets.map((ticket) => {
            const previous = previousById.get(ticket.id);
            return previous && new Date(previous.updatedAt) > new Date(ticket.updatedAt) ? previous : ticket;
          });
        });
      } catch {
        // Keep the open ticket visible while the API is temporarily unavailable.
      }
    };
    window.addEventListener('focus', refreshTickets);
    const timer = window.setInterval(refreshTickets, 3000);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshTickets);
      window.clearInterval(timer);
    };
  }, [selectedId]);

  useEffect(() => {
    (notifications || [])
      .filter((notification) => notification.unread && notification.route === '/support-tickets')
      .forEach((notification) => markNotificationRead(notification.id));
  }, [notifications, markNotificationRead]);

  const visibleTickets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (filter !== 'All' && ticket.status !== filter) return false;
      return !query || [ticket.code, ticket.ownerName, ticket.ownerEmail, ticket.subject, ticket.category]
        .some((value) => String(value || '').toLowerCase().includes(query));
    });
  }, [tickets, filter, search]);

  const selected = tickets.find((ticket) => ticket.id === selectedId) || null;

  useEffect(() => {
    if (!selectedId) return;
    superAdminApi.markSupportTicketRead(selectedId)
      .then((response) => {
        const updated = response.data?.data;
        if (updated) setTickets((current) => current.map((ticket) => ticket.id === updated.id ? updated : ticket));
      })
      .catch(() => {});
  }, [selectedId]);

  const updateTicket = async (payload) => {
    if (!selected || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await superAdminApi.updateSupportTicket(selected.id, payload);
      const updated = response.data?.data;
      setTickets((current) => current.map((ticket) => ticket.id === updated.id ? updated : ticket));
      if (payload.message) setReply('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update support ticket.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {FILTERS.slice(1).map((status) => (
          <div key={status} className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs text-slate-500">{status}</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{tickets.filter((ticket) => ticket.status === status).length}</p>
          </div>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <div className="grid gap-4 xl:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.4fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-indigo-600" /><h2 className="text-sm font-bold text-slate-900">Owner Tickets</h2></div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">{tickets.length}</span>
            </div>
            <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400">
              <Search className="h-4 w-4" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tickets or owners" className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none" />
            </label>
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {FILTERS.map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${filter === item ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>{item}</button>)}
            </div>
          </div>
          {loading ? <p className="p-6 text-center text-xs text-slate-500">Loading support tickets...</p> : visibleTickets.length ? (
            <div className="max-h-[620px] space-y-2.5 overflow-y-auto bg-slate-50/60 p-3">
              {visibleTickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedId(ticket.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                    selectedId === ticket.id
                      ? 'border-indigo-200 bg-white shadow-sm ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white hover:border-indigo-200 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-bold tracking-wide text-indigo-700">{ticket.code}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {ticket.unreadForAdmin && <span className="rounded-full bg-indigo-600 px-2 py-1 text-[9px] font-bold text-white">New reply</span>}
                      <span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${STATUS_STYLES[ticket.status] || STATUS_STYLES.Open}`}>{ticket.status}</span>
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm font-bold leading-5 text-slate-900">{ticket.subject}</p>
                  <p className="mt-1.5 truncate text-xs font-medium text-slate-700">{ticket.ownerName}</p>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-slate-500">{ticket.messages?.at(-1)?.message || ticket.description}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <span className="truncate rounded-md bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">{ticket.category}</span>
                    <time className="shrink-0 text-[10px] text-slate-400">{new Date(ticket.updatedAt || ticket.createdAt).toLocaleDateString()}</time>
                  </div>
                </button>
              ))}
            </div>
          ) : <p className="p-8 text-center text-xs text-slate-500">No support tickets found.</p>}
        </section>

        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {selected ? (
            <>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                <div className="min-w-0"><p className="text-[10px] font-semibold text-indigo-600">{selected.code} · {selected.category}</p><h2 className="mt-1 text-base font-bold text-slate-900">{selected.subject}</h2><p className="mt-1 text-xs text-slate-500">{selected.ownerName}{selected.ownerEmail ? ` · ${selected.ownerEmail}` : ''}</p></div>
                <label className="flex items-center gap-2 text-xs text-slate-500">Status{saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />}<ThemedDropdown value={selected.status} disabled={saving} onChange={(event) => updateTicket({ status: event.target.value })} size="sm" className="min-w-[132px]" buttonClassName="bg-white font-semibold" aria-label="Ticket status">{FILTERS.slice(1).map((status) => <option key={status} value={status}>{status}</option>)}</ThemedDropdown></label>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
                <div className="flex justify-center"><span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-semibold text-slate-500 shadow-sm">{formatMessageDate(selected.createdAt)}</span></div>
                <div className="flex justify-start">
                  <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800 shadow-sm shadow-slate-200/40">
                    <p className="mb-1 text-[9px] font-bold text-indigo-600">{selected.ownerName} · Owner</p>
                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{selected.description}</p>
                    <p className="mt-1 text-right text-[9px] text-slate-400">{formatMessageTime(selected.createdAt)}</p>
                  </div>
                </div>
                {(selected.messages || []).slice(1).map((message) => (
                  <div key={message._id || `${message.authorRole}-${message.createdAt}`} className={`flex ${message.authorRole === 'Super Admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm ${message.authorRole === 'Super Admin' ? 'rounded-tr-sm bg-indigo-600 text-white shadow-indigo-200/50' : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800 shadow-slate-200/40'}`}>
                      <p className={`mb-1 text-[9px] font-bold ${message.authorRole === 'Super Admin' ? 'text-indigo-100' : 'text-indigo-600'}`}>{message.authorName} · {message.authorRole}</p>
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{message.message}</p>
                      <div className={`mt-1 flex items-center justify-end gap-1.5 text-[9px] ${message.authorRole === 'Super Admin' ? 'text-indigo-100' : 'text-slate-400'}`}><span>{formatMessageTime(message.createdAt)}</span>{message.authorRole === 'Super Admin' && <CheckCheck className="h-3 w-3" />}</div>
                    </div>
                  </div>
                ))}
              </div>
              {selected.status === 'Closed' ? (
                <div className="border-t border-slate-100 bg-slate-50 p-4 text-center text-xs font-medium text-slate-500">This ticket is closed. The owner will need to raise a new ticket.</div>
              ) : (
                <form onSubmit={(event) => { event.preventDefault(); if (reply.trim()) updateTicket({ message: reply }); }} className="flex gap-2 border-t border-slate-100 p-3 sm:p-4">
                  <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Reply to the owner..." className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
                  <button type="submit" disabled={saving || !reply.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-50">{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}<span className="hidden sm:inline">{saving ? 'Sending...' : 'Send reply'}</span></button>
                </form>
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500"><MessageSquare className="h-5 w-5" /></span><h2 className="mt-3 text-sm font-bold text-slate-800">Select a support ticket</h2><p className="mt-1 max-w-xs text-xs text-slate-500">Owner messages and resolution history will appear here.</p></div>
          )}
        </section>
      </div>
    </div>
  );
};

export default SupportTickets;
