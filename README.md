# 📅 مواعيدي – منصة حجز مواعيد

منصة Full-stack لحجز المواعيد، فيها ثلاث أدوار: عميل، مقدّم خدمة، وأدمن.

## 📸 صور من المشروع

**حجز موعد: الميعاد المحجوز بيختفي من القائمة (منع التعارض)**
![حجز موعد](docs/screenshots/booking-modal.png)

**متابعة الحجوزات**
![الحجوزات](docs/screenshots/my-bookings.png)

**لوحة تحكم الأدمن**
![لوحة الأدمن](docs/screenshots/admin-dashboard.png)

**قاعدة البيانات (SQLite) والباسوردات مشفّرة بـ bcrypt**
![قاعدة البيانات](docs/screenshots/database.png)

## التقنيات
- **Frontend:** React, Vite, React Router
- **Backend:** Node.js, Express
- **Database:** SQLite (المدمجة في Node)
- **Auth:** JWT + bcrypt

## المميزات
- تسجيل دخول وإنشاء حساب بصلاحيات حسب الدور (RBAC يتحقق منه السيرفر في كل طلب)
- مقدّم الخدمة يضيف خدمات بسعر ومدة، والمواعيد بتتولّد تلقائي من 9ص لـ 5م
- منع تعارض الحجز على مستوى مقدّم الخدمة، ومنع الحجز في الماضي
- تأكيد / إلغاء / إتمام الحجوزات
- لوحة أدمن بالإيرادات وإحصائيات المستخدمين والحجوزات

## المتطلبات
Node.js إصدار 22.13 أو أحدث

## التشغيل محليًا
```bash
# الباك إند  ->  http://localhost:4000
cd server
npm install
npm start

# الواجهة  ->  http://localhost:5173  (في ترمنال تاني)
cd client
npm install
npm run dev
```

## حساب الأدمن
بيتعمل تلقائيًا أول مرة السيرفر يشتغل (الكود في `server/index.js`). غيّر بياناته قبل أي نشر حقيقي.

## هيكل المشروع
```
booking/
├── client/   # واجهة React
└── server/   # API (Express + SQLite)
```

## أهم الـ API endpoints
| Method | Endpoint | الوصف |
|---|---|---|
| POST | `/api/register`, `/api/login` | التسجيل والدخول |
| GET/POST | `/api/services` | عرض وإضافة الخدمات |
| GET | `/api/services/:id/slots?date=` | المواعيد المتاحة |
| POST/GET/PATCH | `/api/bookings` | إنشاء وعرض وتحديث الحجوزات |
| GET | `/api/admin/stats` | إحصائيات الأدمن |

## النشر
- **Backend** (Render / Railway): الأمر `npm start`، والمتغيرات `JWT_SECRET` و`DB_PATH` (على Disk دائم)
- **Frontend** (Vercel): المجلد `client`، والمتغير `VITE_API_URL` برابط الباك إند
