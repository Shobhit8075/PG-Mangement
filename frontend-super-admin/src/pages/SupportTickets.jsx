import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, LifeBuoy, MessageSquare, Search, Send } from 'lucide-react';
import { superAdminApi } from '../services/api';

const FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];
const STATUS_STYLES = {
  Open: 'bg-indigo-50 text-indigo-700',
  'In Progress': 'bg-amber-50 text-amber-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
  Closed: 'bg-slate-100 text-slate-600',
};

const SupportTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await superAdminApi.getSupportTickets();
      const rows = response.data?.data || [];
      setTickets(rows);
      setSelectedId((current) => current || rows[0]?.id || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load support tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const visibleTickets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (filter !== 'All' && ticket.status !== filter) return false;
      return !query || [ticket.code, ticket.ownerName, ticket.ownerEmail, ticket.subject, ticket.category]
        .some((value) => String(value || '').toLowerCase().includes(query));
    });
  }, [tickets, filter, search]);

  const selected = tickets.find((ticket) => ticket.id === selectedId) || null;

  const updateTicket = async (payload) => {
    if (!selected) return;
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
            <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
              {visibleTickets.map((ticket) => (
                <button key={ticket.id} type="button" onClick={() => setSelectedId(ticket.id)} className={`w-full p-4 text-left transition ${selectedId === ticket.id ? 'bg-indigo-50/70' : 'hover:bg-slate-50'}`}>
                  <div className="flex items-start justify-between gap-2"><p className="truncate text-xs font-bold text-slate-900">{ticket.subject}</p><span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${STATUS_STYLES[ticket.status] || STATUS_STYLES.Open}`}>{ticket.status}</span></div>
                  <p className="mt-1 text-[10px] font-medium text-slate-600">{ticket.ownerName} · {ticket.code}</p>
                  <p className="mt-1 line-clamp-1 text-[10px] text-slate-400">{ticket.category} · {new Date(ticket.updatedAt || ticket.createdAt).toLocaleDateString()}</p>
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
                <label className="flex items-center gap-2 text-xs text-slate-500">Status<select value={selected.status} disabled={saving} onChange={(event) => updateTicket({ status: event.target.value })} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-400">{FILTERS.slice(1).map((status) => <option key={status}>{status}</option>)}</select></label>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                <div className="rounded-xl bg-slate-50 p-3.5"><p className="text-[10px] font-bold text-slate-600">Original request</p><p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{selected.description}</p></div>
                {(selected.messages || []).slice(1).map((message) => <div key={message._id || `${message.authorRole}-${message.createdAt}`} className={`rounded-xl p-3.5 ${message.authorRole === 'Super Admin' ? 'ml-5 bg-indigo-50' : 'mr-5 bg-slate-50'}`}><div className="flex items-center justify-between gap-2"><p className="text-[10px] font-bold text-slate-700">{message.authorName} · {message.authorRole}</p><p className="text-[9px] text-slate-400">{message.createdAt ? new Date(message.createdAt).toLocaleString() : ''}</p></div><p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{message.message}</p></div>)}
              </div>
              <form onSubmit={(event) => { event.preventDefault(); if (reply.trim()) updateTicket({ message: reply }); }} className="flex gap-2 border-t border-slate-100 p-3 sm:p-4">
                <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Reply to the owner..." className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
                <button type="submit" disabled={saving || !reply.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-50"><Send className="h-3.5 w-3.5" /><span className="hidden sm:inline">Send reply</span></button>
              </form>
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
