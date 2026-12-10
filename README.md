# مواعيدي – منصة حجز مواعيد (React + Express + SQLite المدمجة في Node، محتاج Node 22.13 أو أحدث)
## التشغيل محليًا
```
cd server && npm install && npm start        # http://localhost:4000
cd client && npm install && npm run dev      # http://localhost:5173
```
حساب أدمن جاهز: admin@demo.com / admin123  (غيّره قبل النشر)
## المميزات
- أدوار: عميل / مقدّم خدمة / أدمن، JWT + bcrypt
- مقدّم الخدمة يضيف خدمات (سعر + مدة)، المواعيد بتتولّد تلقائي 9ص–5م
- منع تعارض الحجز على مستوى مقدّم الخدمة، ومنع الحجز في الماضي
- تأكيد / إلغاء / إتمام الحجوزات، لوحة أدمن بالإحصائيات
## النشر
- Backend على Render/Railway: build `npm install`، start `npm start`، متغيرات: JWT_SECRET, DB_PATH (على Disk دائم)
- Frontend على Vercel: root=client، متغير VITE_API_URL=رابط الباك إند
