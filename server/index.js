import express from 'express'; import cors from 'cors'; import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken';
const SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const db = new DatabaseSync(process.env.DB_PATH || 'data.db');
db.exec(`
create table if not exists users(id integer primary key, name text, email text unique, password text, role text);
create table if not exists services(id integer primary key, provider_id integer, name text, description text, price real, duration integer);
create table if not exists bookings(id integer primary key, service_id integer, client_id integer, date text, time text, status text default 'pending', created_at text default current_timestamp);`);
if (!db.prepare("select 1 from users where role='admin'").get())
  db.prepare('insert into users(name,email,password,role) values(?,?,?,?)').run('Admin', 'admin@demo.com', bcrypt.hashSync('admin123', 10), 'admin');

const app = express(); app.use(cors(), express.json());
const wrap = f => (q, s) => { try { f(q, s) } catch (e) { s.status(400).json({ error: e.message }) } };
const auth = (...roles) => (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').slice(7), SECRET); } catch { return res.status(401).json({ error: 'سجّل دخول الأول' }) }
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'غير مسموح' }); next();
};
const tm = t => { const [h, m] = t.split(':'); return +h * 60 + +m };
const ft = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const sign = u => ({ token: jwt.sign({ id: u.id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' }), user: { id: u.id, name: u.name, role: u.role } });

app.post('/api/register', wrap((req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || password.length < 6) throw new Error('بيانات ناقصة (الباسورد 6 حروف على الأقل)');
  if (!['client', 'provider'].includes(role)) throw new Error('نوع حساب غير صحيح');
  if (db.prepare('select 1 from users where email=?').get(email)) throw new Error('الإيميل مستخدم قبل كده');
  const id = db.prepare('insert into users(name,email,password,role) values(?,?,?,?)').run(name, email, bcrypt.hashSync(password, 10), role).lastInsertRowid;
  res.json(sign({ id, name, role }));
}));
app.post('/api/login', wrap((req, res) => {
  const u = db.prepare('select * from users where email=?').get(req.body.email);
  if (!u || !bcrypt.compareSync(req.body.password || '', u.password)) throw new Error('الإيميل أو الباسورد غلط');
  res.json(sign(u));
}));

app.get('/api/services', (req, res) => res.json(db.prepare('select s.*,u.name provider from services s join users u on u.id=s.provider_id order by s.id desc').all()));
app.post('/api/services', auth('provider'), wrap((req, res) => {
  const { name, description, price, duration } = req.body;
  if (!name || !(price >= 0) || !(duration >= 10)) throw new Error('بيانات الخدمة غير صحيحة');
  db.prepare('insert into services(provider_id,name,description,price,duration) values(?,?,?,?,?)').run(req.user.id, name, description || '', price, duration);
  res.json({ ok: true });
}));
app.delete('/api/services/:id', auth('provider', 'admin'), wrap((req, res) => {
  const s = db.prepare('select * from services where id=?').get(req.params.id);
  if (!s || (req.user.role !== 'admin' && s.provider_id !== req.user.id)) throw new Error('مش موجودة');
  db.prepare("update bookings set status='cancelled' where service_id=? and status in ('pending','confirmed')").run(s.id);
  db.prepare('delete from services where id=?').run(s.id); res.json({ ok: true });
}));

// المواعيد المتاحة: 9ص–5م، بخطوة = مدة الخدمة، وبتمنع أي تعارض مع حجوزات نفس مقدّم الخدمة
function freeSlots(serviceId, date) {
  const s = db.prepare('select * from services where id=?').get(serviceId); if (!s) throw new Error('الخدمة مش موجودة');
  const taken = db.prepare(`select b.time,sv.duration from bookings b join services sv on sv.id=b.service_id
    where sv.provider_id=? and b.date=? and b.status!='cancelled'`).all(s.provider_id, date);
  const out = [], now = new Date(), today = now.toISOString().slice(0, 10), nowMin = now.getHours() * 60 + now.getMinutes();
  for (let m = 540; m + s.duration <= 1020; m += s.duration) {
    if (date < today || (date === today && m <= nowMin)) continue;
    if (!taken.some(t => m < tm(t.time) + t.duration && tm(t.time) < m + s.duration)) out.push(ft(m));
  } return out;
}
app.get('/api/services/:id/slots', wrap((req, res) => res.json(freeSlots(req.params.id, req.query.date))));

app.post('/api/bookings', auth('client'), wrap((req, res) => {
  const { service_id, date, time } = req.body;
  if (!freeSlots(service_id, date).includes(time)) throw new Error('الميعاد ده اتحجز أو مش متاح');
  db.prepare('insert into bookings(service_id,client_id,date,time) values(?,?,?,?)').run(service_id, req.user.id, date, time);
  res.json({ ok: true });
}));
app.get('/api/bookings', auth(), (req, res) => {
  const where = { client: 'b.client_id=?', provider: 's.provider_id=?', admin: '? is not null' }[req.user.role];
  res.json(db.prepare(`select b.*,s.name service,s.price,s.duration,c.name client,p.name provider from bookings b
    join services s on s.id=b.service_id join users c on c.id=b.client_id join users p on p.id=s.provider_id
    where ${where} order by b.date desc,b.time desc`).all(req.user.id));
});
app.patch('/api/bookings/:id', auth(), wrap((req, res) => {
  const b = db.prepare('select b.*,s.provider_id from bookings b join services s on s.id=b.service_id where b.id=?').get(req.params.id);
  const { status } = req.body, u = req.user;
  if (!b) throw new Error('الحجز مش موجود');
  const ok = u.role === 'admin' || (u.role === 'client' && b.client_id === u.id && status === 'cancelled') || (u.role === 'provider' && b.provider_id === u.id && ['confirmed', 'cancelled', 'completed'].includes(status));
  if (!ok) throw new Error('غير مسموح');
  db.prepare('update bookings set status=? where id=?').run(status, b.id); res.json({ ok: true });
}));
app.get('/api/admin/stats', auth('admin'), (req, res) => res.json({
  users: db.prepare('select role,count(*) n from users group by role').all(),
  bookings: db.prepare('select status,count(*) n from bookings group by status').all(),
  revenue: db.prepare("select coalesce(sum(s.price),0) v from bookings b join services s on s.id=b.service_id where b.status in ('confirmed','completed')").get().v,
}));
app.listen(process.env.PORT || 4000, () => console.log('API on', process.env.PORT || 4000));
