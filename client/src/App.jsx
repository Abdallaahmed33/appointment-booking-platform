import { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
const Ctx = createContext(); const useAuth = () => useContext(Ctx);
const BASE = (import.meta.env.VITE_API_URL || '') + '/api';
async function api(path, opts = {}) {
  const t = localStorage.getItem('token');
  const r = await fetch(BASE + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(t && { Authorization: 'Bearer ' + t }) }, body: opts.body && JSON.stringify(opts.body) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'حصل خطأ'); return d;
}
const ST = { pending: 'في الانتظار', confirmed: 'مؤكد', cancelled: 'ملغي', completed: 'تم' };
const ROLE = { client: 'عميل', provider: 'مقدّم خدمة', admin: 'أدمن' };

function Nav() {
  const { user, logout } = useAuth();
  return <header className="nav"><Link to="/" className="logo">📅 مواعيدي</Link><nav>
    <Link to="/">الخدمات</Link>
    {user && <Link to="/bookings">{user.role === 'client' ? 'حجوزاتي' : 'الحجوزات'}</Link>}
    {user?.role === 'provider' && <Link to="/provider">خدماتي</Link>}
    {user?.role === 'admin' && <Link to="/admin">لوحة التحكم</Link>}
    {user ? <button className="ghost" onClick={logout}>خروج ({user.name})</button> : <Link className="btn" to="/auth">دخول / تسجيل</Link>}
  </nav></header>;
}

function BookModal({ s, onClose }) {
  const { user } = useAuth(), nav = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today), [slots, setSlots] = useState([]), [time, setTime] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { setTime(''); api(`/services/${s.id}/slots?date=${date}`).then(setSlots).catch(() => setSlots([])); }, [date]);
  const book = async () => {
    if (!user) return nav('/auth');
    try { await api('/bookings', { method: 'POST', body: { service_id: s.id, date, time } }); nav('/bookings'); } catch (e) { setMsg(e.message); }
  };
  return <div className="overlay" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
    <h3>حجز: {s.name}</h3><p className="muted"><bdi>{s.provider}</bdi> · <bdi>{s.duration}</bdi> دقيقة · <bdi>{s.price}</bdi> ج.م</p>
    <input type="date" min={today} value={date} onChange={e => setDate(e.target.value)} />
    <div className="slots">{slots.length ? slots.map(t => <button key={t} className={'slot' + (t === time ? ' on' : '')} onClick={() => setTime(t)}>{t}</button>) : <p className="muted">مفيش مواعيد متاحة في اليوم ده</p>}</div>
    {msg && <p className="err">{msg}</p>}
    {user && user.role !== 'client' ? <p className="err">الحجز للعملاء فقط</p> : <button className="btn" disabled={!time} onClick={book}>تأكيد الحجز</button>}
  </div></div>;
}

function Home() {
  const [list, setList] = useState([]), [q, setQ] = useState(''), [sel, setSel] = useState(null);
  useEffect(() => { api('/services').then(setList); }, []);
  const f = list.filter(s => (s.name + s.provider + s.description).includes(q));
  return <main><section className="hero"><h1>احجز موعدك في ثواني</h1><p>اختار الخدمة، اختار الوقت، وخلاص.</p>
    <input placeholder="ابحث عن خدمة أو مقدّم خدمة..." value={q} onChange={e => setQ(e.target.value)} /></section>
    <div className="grid">{f.map(s => <div className="card" key={s.id}><h3>{s.name}</h3><p className="muted">{s.description}</p>
      <p>👤 <bdi>{s.provider}</bdi> · ⏱ <bdi>{s.duration}</bdi> د</p><div className="row"><b><bdi>{s.price}</bdi> ج.م</b><button className="btn" onClick={() => setSel(s)}>احجز</button></div></div>)}
      {!f.length && <p className="muted">مفيش خدمات لسه.</p>}</div>
    {sel && <BookModal s={sel} onClose={() => setSel(null)} />}</main>;
}

function AuthPage() {
  const { login } = useAuth(), nav = useNavigate();
  const [reg, setReg] = useState(false), [f, setF] = useState({ role: 'client' }), [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => { e.preventDefault(); try { login(await api(reg ? '/register' : '/login', { method: 'POST', body: f })); nav('/'); } catch (x) { setErr(x.message); } };
  return <main className="narrow"><form className="card" onSubmit={submit}><h2>{reg ? 'إنشاء حساب' : 'تسجيل الدخول'}</h2>
    {reg && <input placeholder="الاسم" onChange={set('name')} required />}
    <input type="email" placeholder="الإيميل" onChange={set('email')} required />
    <input type="password" placeholder="الباسورد" onChange={set('password')} required />
    {reg && <select onChange={set('role')}><option value="client">عميل (عايز أحجز)</option><option value="provider">مقدّم خدمة (عندي خدمات)</option></select>}
    {err && <p className="err">{err}</p>}<button className="btn">{reg ? 'سجّل' : 'ادخل'}</button>
    <p className="muted link" onClick={() => setReg(!reg)}>{reg ? 'عندي حساب' : 'مفيش عندي حساب؟ سجّل'}</p></form></main>;
}

function Bookings() {
  const { user } = useAuth(), [list, setList] = useState([]);
  const load = () => api('/bookings').then(setList); useEffect(() => { load(); }, []);
  const set = async (id, status) => { await api('/bookings/' + id, { method: 'PATCH', body: { status } }); load(); };
  return <main><h2>{user.role === 'client' ? 'حجوزاتي' : 'الحجوزات'}</h2><div className="grid">
    {list.map(b => <div className="card" key={b.id}><div className="row"><h3>{b.service}</h3><span className={'tag ' + b.status}>{ST[b.status]}</span></div>
      <p>📆 {b.date} الساعة {b.time}</p><p className="muted">{user.role === 'client' ? 'مقدّم الخدمة: ' : 'العميل: '}<bdi>{user.role === 'client' ? b.provider : b.client}</bdi> · <bdi>{b.price}</bdi> ج.م</p>
      <div className="row">
        {['pending', 'confirmed'].includes(b.status) && <button className="ghost" onClick={() => set(b.id, 'cancelled')}>إلغاء</button>}
        {user.role !== 'client' && b.status === 'pending' && <button className="btn" onClick={() => set(b.id, 'confirmed')}>تأكيد</button>}
        {user.role !== 'client' && b.status === 'confirmed' && <button className="btn" onClick={() => set(b.id, 'completed')}>تم</button>}</div></div>)}
    {!list.length && <p className="muted">مفيش حجوزات لسه.</p>}</div></main>;
}

function Provider() {
  const { user } = useAuth(), [list, setList] = useState([]), [f, setF] = useState({ name: '', description: '', price: '', duration: 30 }), [err, setErr] = useState('');
  const load = () => api('/services').then(l => setList(l.filter(s => s.provider_id === user.id))); useEffect(() => { load(); }, []);
  const add = async e => { e.preventDefault(); try { await api('/services', { method: 'POST', body: { ...f, price: +f.price, duration: +f.duration } }); setF({ name: '', description: '', price: '', duration: 30 }); setErr(''); load(); } catch (x) { setErr(x.message); } };
  const set = k => e => setF({ ...f, [k]: e.target.value });
  return <main><h2>خدماتي</h2><form className="card form" onSubmit={add}>
    <input placeholder="اسم الخدمة" value={f.name} onChange={set('name')} required /><input placeholder="وصف" value={f.description} onChange={set('description')} />
    <input type="number" placeholder="السعر" value={f.price} onChange={set('price')} required /><input type="number" min="10" step="5" placeholder="المدة بالدقايق" value={f.duration} onChange={set('duration')} required />
    {err && <p className="err">{err}</p>}<button className="btn">إضافة خدمة</button></form>
    <div className="grid">{list.map(s => <div className="card" key={s.id}><h3>{s.name}</h3><p className="muted"><bdi>{s.price}</bdi> ج.م · <bdi>{s.duration}</bdi> د</p>
      <button className="ghost" onClick={async () => { if (confirm('حذف الخدمة وإلغاء حجوزاتها؟')) { await api('/services/' + s.id, { method: 'DELETE' }); load(); } }}>حذف</button></div>)}</div></main>;
}

function Admin() {
  const [s, setS] = useState(null); useEffect(() => { api('/admin/stats').then(setS); }, []);
  if (!s) return null;
  return <main><h2>لوحة التحكم</h2><div className="grid">
    <div className="card"><h3>💰 الإيرادات</h3><b className="big">{s.revenue} ج.م</b></div>
    <div className="card"><h3>👥 المستخدمين</h3>{s.users.map(u => <p key={u.role}>{ROLE[u.role]}: <b>{u.n}</b></p>)}</div>
    <div className="card"><h3>📅 الحجوزات</h3>{s.bookings.map(b => <p key={b.status}>{ST[b.status]}: <b>{b.n}</b></p>)}</div></div>
    <p className="muted">كل الحجوزات في صفحة "الحجوزات".</p></main>;
}

const Guard = ({ roles, children }) => { const { user } = useAuth(); return user && (!roles || roles.includes(user.role)) ? children : <Navigate to="/auth" />; };

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const login = d => { localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); setUser(d.user); };
  const logout = () => { localStorage.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, login, logout }}><BrowserRouter><Nav /><Routes>
    <Route path="/" element={<Home />} /><Route path="/auth" element={<AuthPage />} />
    <Route path="/bookings" element={<Guard><Bookings /></Guard>} />
    <Route path="/provider" element={<Guard roles={['provider']}><Provider /></Guard>} />
    <Route path="/admin" element={<Guard roles={['admin']}><Admin /></Guard>} />
  </Routes></BrowserRouter></Ctx.Provider>;
}
