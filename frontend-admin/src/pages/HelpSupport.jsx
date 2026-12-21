import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Headphones,
  Mail,
  Phone,
  Plus,
  Search,
  Send,
  Ticket,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useLanguage } from '../context/languageStore';

const FILTERS = ['All Tickets', 'Open', 'In Progress', 'Resolved', 'Closed'];
const CATEGORIES = ['General Support', 'Billing & Subscription', 'PG Management', 'Rooms & Beds', 'Technical Issue', 'Account & Login'];

const STATUS_STYLES = {
  Open: 'bg-indigo-50 text-indigo-700',
  'In Progress': 'bg-amber-50 text-amber-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
  Closed: 'bg-slate-100 text-slate-600',
};

const HelpSupport = () => {
  const { admin } = useAuth();
  const { t } = useLanguage();
  const [tickets, setTickets] = useState([]);
  const [contact, setContact] = useState({ supportEmail: '', supportPhone: '' });
  const [activeTab, setActiveTab] = useState('My Tickets');
  const [statusFilter, setStatusFilter] = useState('All Tickets');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [reply, setReply] = useState('');
  const [form, setForm] = useState({ subject: '', category: CATEGORIES[0], description: '' });

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/owner/support/tickets'), api.get('/owner/support/contact')])
      .then(([ticketResponse, contactResponse]) => {
        if (!active) return;
        setTickets(ticketResponse.data?.data || []);
        setContact(contactResponse.data?.data || { supportEmail: '', supportPhone: '' });
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || t('Unable to load support details.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [t]);

  const visibleTickets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesStatus = statusFilter === 'All Tickets' || ticket.status === statusFilter;
      const matchesQuery = !query || [ticket.code, ticket.subject, ticket.category, ticket.description]
        .some((value) => String(value || '').toLowerCase().includes(query));
      return matchesStatus && matchesQuery;
    });
  }, [tickets, search, statusFilter]);

  const openRaiseForm = () => {
    setError('');
    setNotice('');
    setActiveTab('Raise Token');
  };

  const handleCreateTicket = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post('/owner/support/tickets', form);
      setTickets((current) => [response.data.data, ...current]);
      setForm({ subject: '', category: CATEGORIES[0], description: '' });
      setActiveTab('My Tickets');
      setNotice(`${t('Support token created')}: ${response.data.data.code}`);
    } catch (err) {
      setError(err.response?.data?.message || t('Unable to raise support token.'));
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (event) => {
    event.preventDefault();
    if (!selectedTicket || !reply.trim()) return;
    setSaving(true);
    setError('');
    try {
      const response = await api.post(`/owner/support/tickets/${selectedTicket.id}/replies`, { message: reply });
      const updatedTicket = response.data.data;
      setTickets((current) => current.map((ticket) => ticket.id === updatedTicket.id ? updatedTicket : ticket));
      setSelectedTicket(updatedTicket);
      setReply('');
    } catch (err) {
      setError(err.response?.data?.message || t('Unable to send reply.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 p-4 pb-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">{t('Help & Support')}</h1>
          <p className="text-[11px] text-slate-500">{t('Support Tokens & Assistance')}</p>
        </div>
        <button type="button" onClick={openRaiseForm} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700">
          <Plus className="h-3.5 w-3.5" />{t('New Token')}
        </button>
      </header>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-950 p-4 text-white shadow-lg shadow-indigo-900/15">
        <div className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-indigo-100 ring-1 ring-white/10"><Headphones className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold">{t('Support Desk & Tokens')}</h2>
            <p className="mt-0.5 truncate text-[10px] text-indigo-100/75">{admin?.name || t('Owner')} · {t('Raise a token and track support')}</p>
          </div>
          <span className="ml-auto flex h-8 min-w-8 items-center justify-center rounded-full bg-white/10 px-2 text-xs font-bold">{tickets.length}</span>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1">
        {[
          ['My Tickets', Ticket],
          ['Raise Token', Plus],
          ['Contact & FAQ', Phone],
        ].map(([tab, Icon]) => (
          <button key={tab} type="button" onClick={() => { setActiveTab(tab); setError(''); setNotice(''); }} className={`flex min-h-9 items-center justify-center gap-1 rounded-xl px-1.5 text-[10px] font-semibold transition ${activeTab === tab ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-500 hover:bg-slate-50'}`}>
            <Icon className="h-3.5 w-3.5 shrink-0" />{t(tab)}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">{t(error)}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">{notice}</p>}

      {activeTab === 'My Tickets' && (
        <div className="space-y-3">
          <label className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-slate-400 shadow-sm shadow-slate-100/60">
            <Search className="h-4 w-4 shrink-0" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search by token, subject, note...')} className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" />
          </label>

          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {FILTERS.map((filter) => (
              <button key={filter} type="button" onClick={() => setStatusFilter(filter)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ${statusFilter === filter ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'}`}>
                {t(filter)}{filter === 'All Tickets' ? ` (${tickets.length})` : ''}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2">{[0, 1].map((key) => <div key={key} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-slate-100" />)}</div>
          ) : visibleTickets.length ? (
            <div className="space-y-2.5">
              {visibleTickets.map((ticket) => (
                <button key={ticket.id} type="button" onClick={() => setSelectedTicket(ticket)} className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm shadow-slate-100/60 transition hover:border-indigo-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{ticket.subject}</p>
                      <p className="mt-1 text-[10px] text-slate-500">{ticket.code} · {t(ticket.category)}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${STATUS_STYLES[ticket.status] || STATUS_STYLES.Open}`}>{t(ticket.status)}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-600">{ticket.description}</p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{new Date(ticket.updatedAt || ticket.createdAt).toLocaleDateString()}</span>
                    <span className="inline-flex items-center gap-1 text-indigo-600">{t('View conversation')}<ArrowRight className="h-3 w-3" /></span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <section className="rounded-3xl border border-slate-200 bg-white px-5 py-8 text-center shadow-sm shadow-slate-100/70">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400"><Ticket className="h-6 w-6" /></span>
              <h2 className="mt-3 text-sm font-bold text-slate-800">{search || statusFilter !== 'All Tickets' ? t('No matching tickets') : t('No support tokens yet')}</h2>
              <p className="mx-auto mt-1.5 max-w-[250px] text-[11px] leading-relaxed text-slate-500">{t('Facing an issue with billing, printer, or account? Raise a token and track Super Admin resolution here.')}</p>
              <button type="button" onClick={openRaiseForm} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"><Plus className="h-3.5 w-3.5" />{tickets.length ? t('Raise Token') : t('Raise First Token')}</button>
            </section>
          )}
        </div>
      )}

      {activeTab === 'Raise Token' && (
        <form onSubmit={handleCreateTicket} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-100/70">
          <div>
            <label className="text-[11px] font-semibold text-slate-700">{t('Issue Category')}</label>
            <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400">
              {CATEGORIES.map((category) => <option key={category} value={category}>{t(category)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-700">{t('Subject')}</label>
            <input required minLength={4} maxLength={120} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder={t('Briefly describe the issue')} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-700">{t('Details')}</label>
            <textarea required minLength={10} maxLength={3000} rows={5} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder={t('Tell us what happened and what you need help with...')} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed outline-none focus:border-indigo-400" />
            <p className="mt-1 text-right text-[10px] text-slate-400">{form.description.length}/3000</p>
          </div>
          <button type="submit" disabled={saving} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60">
            {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Send className="h-3.5 w-3.5" />}
            {saving ? t('Creating token...') : t('Raise Support Token')}
          </button>
        </form>
      )}

      {activeTab === 'Contact & FAQ' && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">{t('Contact Support')}</h2>
            <p className="mt-1 text-[11px] text-slate-500">{t('Reach our support team directly.')}</p>
            {contact.supportEmail && <a href={`mailto:${contact.supportEmail}`} className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700"><Mail className="h-4 w-4" /></span><span className="min-w-0 flex-1 truncate">{contact.supportEmail}</span><ArrowRight className="h-4 w-4 text-slate-400" /></a>}
            {contact.supportPhone && <a href={`tel:${contact.supportPhone.replace(/[^+\d]/g, '')}`} className="mt-2 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700"><Phone className="h-4 w-4" /></span><span className="min-w-0 flex-1">{contact.supportPhone}</span><ArrowRight className="h-4 w-4 text-slate-400" /></a>}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">{t('Frequently Asked Questions')}</h2>
            {[
              ['How can I track my support ticket?', 'Open My Tickets to check its latest status and replies.'],
              ['How long does support take to respond?', 'The support team will reply in your ticket as soon as possible.'],
              ['Can I reopen a resolved ticket?', 'Reply to a resolved ticket and it will reopen automatically.'],
            ].map(([question, answer]) => <details key={question} className="group border-b border-slate-100 py-3 last:border-0 last:pb-0"><summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-700">{t(question)}<ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-open:rotate-180" /></summary><p className="mt-2 text-[11px] leading-relaxed text-slate-500">{t(answer)}</p></details>)}
          </section>
        </div>
      )}

      {selectedTicket && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[1px]" onClick={() => setSelectedTicket(null)}>
          <section role="dialog" aria-modal="true" aria-label={selectedTicket.subject} className="relative max-h-[88vh] w-full overflow-hidden rounded-t-3xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
              <div className="min-w-0"><p className="text-[10px] font-semibold text-indigo-600">{selectedTicket.code} · {t(selectedTicket.category)}</p><h2 className="mt-1 text-sm font-bold text-slate-900">{selectedTicket.subject}</h2></div>
              <button type="button" onClick={() => setSelectedTicket(null)} aria-label={t('Close')} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </header>
            <div className="max-h-[55vh] space-y-3 overflow-y-auto p-4">
              <div className="flex items-center gap-2"><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${STATUS_STYLES[selectedTicket.status] || STATUS_STYLES.Open}`}>{t(selectedTicket.status)}</span><span className="text-[10px] text-slate-400">{new Date(selectedTicket.createdAt).toLocaleString()}</span></div>
              <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">{selectedTicket.description}</div>
              {(selectedTicket.messages || []).slice(1).map((message) => <div key={message._id || `${message.authorRole}-${message.createdAt}`} className={`rounded-xl p-3 ${message.authorRole === 'Super Admin' ? 'bg-indigo-50' : 'bg-slate-50'}`}><p className="text-[10px] font-bold text-slate-700">{message.authorName} · {message.authorRole}</p><p className="mt-1 text-xs leading-relaxed text-slate-700">{message.message}</p></div>)}
            </div>
            <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-100 p-3">
              <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder={t('Write a reply...')} className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
              <button type="submit" disabled={saving || !reply.trim()} aria-label={t('Send reply')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default HelpSupport;
