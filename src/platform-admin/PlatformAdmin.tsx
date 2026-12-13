import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AccountBalanceWallet, Apartment, Assessment, Business, CheckCircle,
  ExpandMore as ChevronDown, MonetizationOn as CircleDollarSign, AccessTime as Clock3,
  CreditCard, Dashboard as LayoutDashboard, Logout as LogOut, Menu, Add as Plus,
  Refresh as RefreshCw, Search, VerifiedUser as ShieldCheck, Store, People as Users,
  Close as X, WarningAmber as AlertTriangle,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { http } from '../services/real/http';
import './platform-admin.css';

type Company = { id: string; name: string; slug: string; owner_email: string; is_verified: boolean; subscription_status: string; pricing_model: string; company_price: number; counter_price: number; subscription_starts_at: string | null; subscription_ends_at: string | null; counters_count: number; shop_locations_count: number; users_count: number; created_at: string };
type PlatformUser = { id: string; full_name: string; email: string; role: string; is_active: boolean; is_superuser: boolean; company_name: string; created_at: string };
type Payment = { id: string; company_id?: string; company_name: string; amount: number; currency: string; status: string; method: string; reference: string; due_date: string | null; notes: string; created_at: string };
type Overview = { sales_trend: { month: string; total: number }[]; companies_total: number; companies_active: number; companies_pending: number; companies_suspended: number; shops_total: number; counters_total: number; counters_active: number; users_total: number; users_active: number; sales_total: number; sales_today: number; payments_paid: number; payments_pending: number; recent_companies: Company[]; recent_payments: Payment[] };
type Section = 'overview' | 'companies' | 'subscriptions' | 'payments' | 'users';
type Modal = 'company' | 'payment' | 'pricing' | null;

const emptyOverview: Overview = { sales_trend: [], companies_total: 0, companies_active: 0, companies_pending: 0, companies_suspended: 0, shops_total: 0, counters_total: 0, counters_active: 0, users_total: 0, users_active: 0, sales_total: 0, sales_today: 0, payments_paid: 0, payments_pending: 0, recent_companies: [], recent_payments: [] };
const unwrap = <T,>(data: T[] | { rows?: T[]; results?: T[] }): T[] => Array.isArray(data) ? data : data.rows ?? data.results ?? [];
const money = (value: number, currency = 'PKR') => new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format((value || 0) / 100);
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString() : '—';

const navigation: { id: Section; label: string; icon: ReactNode; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard />, group: 'Workspace' },
  { id: 'companies', label: 'Companies', icon: <Business />, group: 'Workspace' },
  { id: 'subscriptions', label: 'Subscriptions & pricing', icon: <CreditCard />, group: 'Finance' },
  { id: 'payments', label: 'Payments', icon: <AccountBalanceWallet />, group: 'Finance' },
  { id: 'users', label: 'Platform users', icon: <Users />, group: 'Control' },
];

export default function PlatformAdmin() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  const [section, setSection] = useState<Section>('overview');
  const [overview, setOverview] = useState<Overview>(emptyOverview);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<Modal>(null);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const [o, c, u, p] = await Promise.all([
        http.get<Overview>('/platform-admin/overview'),
        http.get<Company[] | { results: Company[] }>('/platform-admin/companies', { query: { page_size: 100 } }),
        http.get<PlatformUser[] | { results: PlatformUser[] }>('/platform-admin/users', { query: { page_size: 100 } }),
        http.get<Payment[] | { results: Payment[] }>('/platform-admin/payments', { query: { page_size: 100 } }),
      ]);
      setOverview(o); setCompanies(unwrap(c)); setUsers(unwrap(u)); setPayments(unwrap(p));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load platform data.');
    } finally { setBusy(false); }
  }, []);

  useEffect(() => { if (isAuthenticated) void load(); }, [isAuthenticated, load]);
  const filteredCompanies = useMemo(() => companies.filter(c => `${c.name} ${c.owner_email} ${c.slug}`.toLowerCase().includes(search.toLowerCase())), [companies, search]);
  const filteredUsers = useMemo(() => users.filter(u => `${u.full_name} ${u.email} ${u.company_name} ${u.role}`.toLowerCase().includes(search.toLowerCase())), [users, search]);
  const filteredPayments = useMemo(() => payments.filter(p => `${p.company_name} ${p.reference} ${p.status}`.toLowerCase().includes(search.toLowerCase())), [payments, search]);

  const openModal = (kind: Modal, company?: Company) => {
    setSelectedCompany(company ?? null); setForm(company ? { company_id: company.id, pricing_model: company.pricing_model, company_price: String(company.company_price / 100), counter_price: String(company.counter_price / 100), subscription_status: company.subscription_status, subscription_starts_at: company.subscription_starts_at ?? '', subscription_ends_at: company.subscription_ends_at ?? '' } : {}); setModal(kind);
  };
  const saveModal = async () => {
    setBusy(true); setError('');
    try {
      if (modal === 'company') await http.post('/platform-admin/companies', { name: form.name, owner_name: form.owner_name, owner_email: form.owner_email, owner_password: form.owner_password });
      if (modal === 'payment') await http.post('/platform-admin/payments', { company_id: form.company_id, amount: Math.round(Number(form.amount) * 100), currency: form.currency || 'PKR', status: form.status || 'pending', method: form.method ?? '', reference: form.reference ?? '', due_date: form.due_date || null, notes: form.notes ?? '' });
      if (modal === 'pricing' && selectedCompany) await http.patch(`/platform-admin/companies/${selectedCompany.id}`, { pricing_model: form.pricing_model, company_price: Math.round(Number(form.company_price || 0) * 100), counter_price: Math.round(Number(form.counter_price || 0) * 100), subscription_status: form.subscription_status, subscription_starts_at: form.subscription_starts_at || null, subscription_ends_at: form.subscription_ends_at || null, is_verified: selectedCompany.is_verified || form.subscription_status === 'active' });
      setModal(null); setNotice('Changes saved successfully.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save changes.'); }
    finally { setBusy(false); }
  };
  const updateCompany = async (company: Company, patch: Partial<Company>) => {
    setBusy(true); setError('');
    try { await http.patch(`/platform-admin/companies/${company.id}`, patch); setNotice('Company updated.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Update failed.'); }
    finally { setBusy(false); }
  };
  const updateUser = async (platformUser: PlatformUser) => {
    setBusy(true); setError('');
    try { await http.patch(`/platform-admin/users/${platformUser.id}`, { is_active: !platformUser.is_active }); setNotice('User account status updated.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Update failed.'); }
    finally { setBusy(false); }
  };
  const updateUserRole = async (platformUser: PlatformUser, role: string) => {
    setBusy(true); setError('');
    try { await http.patch(`/platform-admin/users/${platformUser.id}`, { role }); setNotice(`Role updated for ${platformUser.full_name}.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Role update failed.'); }
    finally { setBusy(false); }
  };

  const updatePayment = async (payment: Payment, status: string) => {
    setBusy(true); setError('');
    try { await http.patch(`/platform-admin/payments/${payment.id}`, { status }); setNotice('Payment status updated.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Update failed.'); }
    finally { setBusy(false); }
  };

  if (authLoading) return <div className="pa-loading">Loading platform administration…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: '/platform-admin/' }} />;

  const title = navigation.find(n => n.id === section)?.label ?? 'Overview';
  const companyRows = section === 'subscriptions' ? filteredCompanies : filteredCompanies;
  const renderCompanies = (rows: Company[]) => <div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Company</th><th>Owner</th><th>POS counters</th><th>Subscription</th><th>Verification</th><th>Joined</th><th /></tr></thead><tbody>{rows.map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.slug}</small></td><td>{c.owner_email}</td><td>{c.counters_count}</td><td><span className={`pa-status ${c.subscription_status}`}>{c.subscription_status}</span></td><td><span className={`pa-status ${c.is_verified ? 'active' : 'pending'}`}>{c.is_verified ? 'Verified' : 'Unverified'}</span></td><td>{date(c.created_at)}</td><td><div className="pa-actions"><button onClick={() => openModal('pricing', c)}>Pricing</button><button onClick={() => updateCompany(c, c.subscription_status === 'suspended' ? { subscription_status: 'active', is_verified: true } : { subscription_status: 'suspended' })}>{c.subscription_status === 'suspended' ? 'Reactivate' : 'Suspend'}</button><button onClick={() => updateCompany(c, { is_verified: !c.is_verified, subscription_status: !c.is_verified ? 'active' : 'pending' })}>{c.is_verified ? 'Unverify' : 'Verify & activate'}</button></div></td></tr>)}</tbody></table>{!rows.length && <div className="pa-empty">No companies found.</div>}</div>;

  return <div className="pa-shell">
    <aside className={`pa-sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="pa-brand"><div className="pa-brand-mark"><ShieldCheck /></div><div><b>POS<span>HUB</span></b><small>PLATFORM CONTROL</small></div><button className="pa-mobile-close" onClick={() => setMobileOpen(false)}><X /></button></div>
      <div className="pa-workspace-label">SAAS MANAGEMENT</div>
      {['Workspace', 'Finance', 'Control'].map(group => <div className="pa-nav-group" key={group}><div className="pa-nav-caption">{group}</div>{navigation.filter(n => n.group === group).map(item => <button key={item.id} className={`pa-nav-item ${section === item.id ? 'selected' : ''}`} onClick={() => { setSection(item.id); setSearch(''); setMobileOpen(false); }}><span>{item.icon}</span>{item.label}{item.id === 'companies' && overview.companies_pending > 0 && <i>{overview.companies_pending}</i>}</button>)}</div>)}
      <div className="pa-sidebar-bottom"><div className="pa-security-note"><ShieldCheck /><span><b>Protected workspace</b><small>Super Admin access only</small></span></div><button className="pa-logout" onClick={() => void logout()}><LogOut /> Sign out</button></div>
    </aside>
    {mobileOpen && <button className="pa-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
    <main className="pa-main">
      <header className="pa-topbar"><button className="pa-menu-btn" onClick={() => setMobileOpen(true)}><Menu /></button><div className="pa-breadcrumb">Platform <span>/</span> <b>{title}</b></div><div className="pa-top-actions"><span className="pa-live"><i /> Platform live</span><button className="pa-refresh" onClick={() => void load()} disabled={busy}><RefreshCw className={busy ? 'spin' : ''} /> Refresh</button><div className="pa-avatar">{(user?.name ?? 'A').slice(0, 1).toUpperCase()}</div><div className="pa-user-meta"><b>{user?.name ?? 'Administrator'}</b><small>Super Administrator</small></div></div></header>
      <div className="pa-content"><div className="pa-page-heading"><div><div className="pa-eyebrow">CENTRAL PLATFORM MANAGEMENT</div><h1>{title}</h1><p>Manage customer companies, subscriptions, payments, users, shops and POS counters from one secure workspace.</p></div><div className="pa-heading-actions">{section === 'companies' && <button className="pa-primary" onClick={() => openModal('company')}><Plus /> Add company</button>}{section === 'payments' && <button className="pa-primary" onClick={() => openModal('payment')}><Plus /> Record payment</button>}</div></div>
      {error && <div className="pa-alert error"><AlertTriangle />{error}<button onClick={() => setError('')}><X /></button></div>}{notice && <div className="pa-alert success"><CheckCircle />{notice}<button onClick={() => setNotice('')}><X /></button></div>}
      {section === 'overview' && <>
        <div className="pa-welcome"><div><span>PLATFORM OVERVIEW</span><h2>Your entire POS ecosystem, at a glance.</h2><p>Live totals from companies, shops, counters, users, sales and recorded subscription payments.</p></div><div className="pa-welcome-icon"><Apartment /></div></div>
        <div className="pa-kpis"><Kpi icon={<Business />} label="Total companies" value={overview.companies_total} note={`${overview.companies_active} active subscriptions`} tone="blue"/><Kpi icon={<Store />} label="POS counters" value={overview.counters_total} note={`${overview.counters_active} currently active`} tone="violet"/><Kpi icon={<Users />} label="Platform users" value={overview.users_total} note={`${overview.users_active} active accounts`} tone="teal"/><Kpi icon={<Clock3 />} label="Pending approvals" value={overview.companies_pending} note={`${overview.companies_suspended} suspended`} tone="amber"/></div>
        <div className="pa-kpis pa-kpis-finance"><Kpi icon={<Assessment />} label="Recorded POS sales" value={money(overview.sales_total)} note={`Today: ${money(overview.sales_today)}`} tone="blue"/><Kpi icon={<CircleDollarSign />} label="Payments received" value={money(overview.payments_paid)} note="Recorded subscription payments" tone="teal"/><Kpi icon={<AccountBalanceWallet />} label="Outstanding payments" value={money(overview.payments_pending)} note="Pending and overdue records" tone="amber"/></div>
        <div className="pa-grid-two pa-overview-lower"><section className="pa-panel pa-chart-panel"><PanelTitle title="Sales volume · last six months" action="Refresh data" onAction={() => void load()}/><div className="pa-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={overview.sales_trend} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}><defs><linearGradient id="paSalesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5b83e6" stopOpacity={0.25}/><stop offset="100%" stopColor="#5b83e6" stopOpacity={0.02}/></linearGradient></defs><CartesianGrid stroke="#edf1f6" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{ fontSize: 9, fill: "#8793a4" }} axisLine={false} tickLine={false}/><YAxis tick={{ fontSize: 9, fill: "#8793a4" }} tickFormatter={(value) => `${(Number(value) / 100000).toFixed(0)}k`} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => money(Number(value))}/><Area type="monotone" dataKey="total" stroke="#547be0" strokeWidth={2.5} fill="url(#paSalesFill)"/></AreaChart></ResponsiveContainer></div></section><section className="pa-panel"><PanelTitle title="Recently registered companies" action="View all" onAction={() => setSection('companies')}/>{overview.recent_companies.length ? <div className="pa-compact-list">{overview.recent_companies.map(c => <div className="pa-compact-row" key={c.id}><div className="pa-company-avatar">{c.name.slice(0,1).toUpperCase()}</div><div className="pa-grow"><b>{c.name}</b><small>{c.owner_email} · {c.counters_count} counters</small></div><span className={`pa-status ${c.subscription_status}`}>{c.subscription_status}</span></div>)}</div> : <div className="pa-empty">No companies registered yet.</div>}</section><section className="pa-panel"><PanelTitle title="Recent payments" action="View all" onAction={() => setSection('payments')}/>{overview.recent_payments.length ? <div className="pa-compact-list">{overview.recent_payments.map(p => <div className="pa-compact-row" key={p.id}><div className="pa-payment-icon"><CreditCard /></div><div className="pa-grow"><b>{p.company_name}</b><small>{p.reference || 'No reference'} · {date(p.created_at)}</small></div><div className="pa-payment-amount"><b>{money(p.amount, p.currency)}</b><span className={`pa-status ${p.status}`}>{p.status}</span></div></div>)}</div> : <div className="pa-empty">No payment records yet. Record payments when received.</div>}</section></div>
      </>}
      {(section === 'companies' || section === 'subscriptions') && <section className="pa-panel pa-full-panel"><div className="pa-toolbar"><div><b>{section === 'subscriptions' ? 'Subscription and pricing register' : 'All customer companies'}</b><small>{section === 'subscriptions' ? 'Admin-controlled pricing and activation status for each tenant.' : 'Verify, activate, suspend and manage customer accounts.'}</small></div><div className="pa-search"><Search/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search companies…"/></div></div>{section === 'subscriptions' ? <div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Company</th><th>Pricing model</th><th>Company price</th><th>Per counter</th><th>Subscription period</th><th>Status</th><th /></tr></thead><tbody>{companyRows.map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.owner_email}</small></td><td className="capitalize">{c.pricing_model}</td><td>{money(c.company_price)}</td><td>{money(c.counter_price)}</td><td>{date(c.subscription_starts_at)} – {date(c.subscription_ends_at)}</td><td><span className={`pa-status ${c.subscription_status}`}>{c.subscription_status}</span></td><td><button className="pa-link-btn" onClick={() => openModal('pricing', c)}>Manage pricing</button></td></tr>)}</tbody></table>{!companyRows.length && <div className="pa-empty">No companies found.</div>}</div> : renderCompanies(filteredCompanies)}</section>}
      {section === 'payments' && <section className="pa-panel pa-full-panel"><div className="pa-toolbar"><div><b>Subscription payment ledger</b><small>Manually record payments; this does not initiate automatic charges.</small></div><div className="pa-search"><Search/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search payments…"/></div></div><div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Company</th><th>Amount</th><th>Method</th><th>Reference</th><th>Due date</th><th>Status</th><th /></tr></thead><tbody>{filteredPayments.map(p => <tr key={p.id}><td><strong>{p.company_name}</strong><small>{date(p.created_at)}</small></td><td>{money(p.amount, p.currency)}</td><td>{p.method || '—'}</td><td>{p.reference || '—'}</td><td>{date(p.due_date)}</td><td><span className={`pa-status ${p.status}`}>{p.status}</span></td><td>{p.status !== 'paid' && p.status !== 'void' && <button className="pa-link-btn" onClick={() => void updatePayment(p, 'paid')}>Mark paid</button>}</td></tr>)}</tbody></table>{!filteredPayments.length && <div className="pa-empty">No payment records yet. Use Record payment when a customer pays.</div>}</div></section>}
      {section === 'users' && <section className="pa-panel pa-full-panel"><div className="pa-toolbar"><div><b>All tenant users</b><small>Platform-wide account directory. Activate or deactivate tenant accounts centrally.</small></div><div className="pa-search"><Search/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users…"/></div></div><div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>User</th><th>Company</th><th>Shop / counter</th><th>Role</th><th>Account</th><th>Joined</th><th /></tr></thead><tbody>{filteredUsers.map(u => <tr key={u.id}><td><strong>{u.full_name}</strong><small>{u.email}</small></td><td>{u.company_name}</td><td>{'—'}</td><td><select value={u.role} disabled={busy} onChange={e => void updateUserRole(u, e.target.value)}><option value="owner">Owner</option><option value="admin">Admin</option><option value="manager">Manager</option><option value="cashier">Cashier</option><option value="inventory_manager">Inventory Manager</option><option value="accountant">Accountant</option><option value="supervisor">Supervisor</option></select></td><td><span className={`pa-status ${u.is_active ? 'active' : 'suspended'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td><td>{date(u.created_at)}</td><td><button className="pa-link-btn" onClick={() => void updateUser(u)}>{u.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table>{!filteredUsers.length && <div className="pa-empty">No users found.</div>}</div></section>}
      <footer className="pa-footer"><span>POSHUB Platform Control</span><span>Tenant data is isolated by company; counters share shop inventory.</span></footer>
      </div>
    </main>
    {modal && <div className="pa-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null); }}><div className="pa-modal"><div className="pa-modal-head"><div><span>PLATFORM MANAGEMENT</span><h2>{modal === 'company' ? 'Add customer company' : modal === 'payment' ? 'Record subscription payment' : `Manage ${selectedCompany?.name}`}</h2></div><button onClick={() => setModal(null)}><X/></button></div>
      {modal === 'company' && <><Field label="Company name" value={form.name ?? ''} onChange={v => setForm({ ...form, name: v })} placeholder="e.g. Green Bowl Restaurant"/><Field label="Owner full name" value={form.owner_name ?? ''} onChange={v => setForm({ ...form, owner_name: v })}/><Field label="Owner email" type="email" value={form.owner_email ?? ''} onChange={v => setForm({ ...form, owner_email: v })}/><Field label="Temporary owner password" type="password" value={form.owner_password ?? ''} onChange={v => setForm({ ...form, owner_password: v })}/><p className="pa-help">Creates the company and its first Owner account. The company remains pending until you verify payment and activate its subscription.</p></>}
      {modal === 'payment' && <><SelectField label="Company" value={form.company_id ?? ''} onChange={v => setForm({ ...form, company_id: v })} options={companies.map(c => [c.id, c.name] as [string, string])}/><Field label="Amount (PKR)" type="number" value={form.amount ?? ''} onChange={v => setForm({ ...form, amount: v })}/><div className="pa-form-grid"><SelectField label="Payment status" value={form.status ?? 'pending'} onChange={v => setForm({ ...form, status: v })} options={['pending','paid','overdue','void'].map(v => [v, v] as [string, string])}/><SelectField label="Method" value={form.method ?? ''} onChange={v => setForm({ ...form, method: v })} options={['cash','bank_transfer','card','online','other'].map(v => [v, v.replace('_',' ')] as [string, string])}/></div><Field label="Reference / transaction ID" value={form.reference ?? ''} onChange={v => setForm({ ...form, reference: v })}/><Field label="Due date" type="date" value={form.due_date ?? ''} onChange={v => setForm({ ...form, due_date: v })}/><Field label="Notes" value={form.notes ?? ''} onChange={v => setForm({ ...form, notes: v })}/></>}
      {modal === 'pricing' && <><div className="pa-form-grid"><SelectField label="Pricing model" value={form.pricing_model ?? 'company'} onChange={v => setForm({ ...form, pricing_model: v })} options={['company','counter','hybrid'].map(v => [v, v === 'company' ? 'Company-wide' : v === 'counter' ? 'Per POS counter' : 'Hybrid'] as [string, string])}/><SelectField label="Subscription status" value={form.subscription_status ?? 'pending'} onChange={v => setForm({ ...form, subscription_status: v })} options={['pending','active','suspended','expired'].map(v => [v, v] as [string, string])}/></div><div className="pa-form-grid"><Field label="Company price (PKR)" type="number" value={form.company_price ?? '0'} onChange={v => setForm({ ...form, company_price: v })}/><Field label="Price per POS counter (PKR)" type="number" value={form.counter_price ?? '0'} onChange={v => setForm({ ...form, counter_price: v })}/></div><div className="pa-form-grid"><Field label="Starts on" type="date" value={form.subscription_starts_at ?? ''} onChange={v => setForm({ ...form, subscription_starts_at: v })}/><Field label="Ends on" type="date" value={form.subscription_ends_at ?? ''} onChange={v => setForm({ ...form, subscription_ends_at: v })}/></div><p className="pa-help">Prices are stored in paisa. Activating a subscription also verifies the company. No automatic customer charges are made.</p></>}
      <div className="pa-modal-actions"><button className="pa-secondary" onClick={() => setModal(null)}>Cancel</button><button className="pa-primary" disabled={busy || (modal === 'company' && (!form.name || !form.owner_name || !form.owner_email || !form.owner_password)) || (modal === 'payment' && (!form.company_id || !form.amount))} onClick={() => void saveModal()}>{busy ? 'Saving…' : 'Save changes'}</button></div></div></div>}
  </div>;
}

function Kpi({ icon, label, value, note, tone }: { icon: ReactNode; label: string; value: ReactNode; note: string; tone: string }) { return <div className="pa-kpi"><div className={`pa-kpi-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
function PanelTitle({ title, action, onAction }: { title: string; action: string; onAction: () => void }) { return <div className="pa-panel-title"><b>{title}</b><button onClick={onAction}>{action} <ChevronDown /></button></div>; }
function Field({ label, value, onChange, type = 'text', placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) { return <label className="pa-field"><span>{label}</span><input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)}/></label>; }
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) { return <label className="pa-field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}><option value="">Select…</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>; }
