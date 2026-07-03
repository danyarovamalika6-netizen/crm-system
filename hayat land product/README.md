# 🏫 Hayat Land Academy — CRM Tizimi

O'quv markaz uchun to'liq boshqaruv tizimi (React + TypeScript + Tailwind CSS)

## 🚀 VS Code da ishga tushirish

### 1-qadam: Node.js o'rnatish
https://nodejs.org saytidan **Node.js 18+** yuklab oling va o'rnating.

### 2-qadam: Loyihani oching
```bash
# Papkani VS Code da oching
code .
```

### 3-qadam: Terminalda paketlarni o'rnating
VS Code ichida `Ctrl+` ` (backtick) bosib terminal oching, keyin:
```bash
npm install
```

### 4-qadam: Loyihani ishga tushiring
```bash
npm run dev
```

Brauzerda **http://localhost:5173** manzilini oching! 🎉

---

## 🔑 Tizimga kirish

| Rol | Username | Parol |
|-----|----------|-------|
| Direktor | `director` | `HayatLand2026` |
| Admin | `admin` | `Admin2026` |
| O'qituvchi | `sardor` | `Teacher2026` |

---

## 📁 Loyiha tuzilishi

```
src/
├── App.tsx          ← Asosiy kod (barcha sahifalar)
├── main.tsx         ← Entry point
├── index.css        ← Global styles + Tailwind
├── components/
│   └── ui/          ← Shadcn/UI komponentlar (55 ta)
├── hooks/           ← Custom React hooks
├── lib/             ← Yordamchi funksiyalar
└── pages/           ← Sahifalar
```

---

## ✨ Imkoniyatlar

- 🏠 **Dashboard** — Statistika va umumiy ko'rinish
- 📚 **Guruhlar** — Guruhlarni boshqarish
- 👥 **O'quvchilar** — O'quvchilar ro'yxati va to'lov holati
- 💰 **To'lovlar** — To'lovlarni qabul qilish
- 📋 **Davomat** — Kunlik davomat
- 📅 **Dars jadvali** — Haftalik jadval
- 📊 **Hisobot** — Moliyaviy hisobotlar
- 💸 **Xarajatlar** — Xarajatlarni boshqarish
- 👨‍🏫 **O'qituvchilar** — Xodimlar va oylik hisob
- 📬 **Xabarlar** — Ichki xabarlash tizimi
- ⚙️ **Sozlamalar** — Profil va markaz ma'lumotlari

---

## 🛠 Texnologiyalar

- **React 18** + **TypeScript**
- **Tailwind CSS v4**
- **Vite** (tezkor build tool)
- **localStorage** (demo rejimida ma'lumotlar saqlash)
- **Express** backend (`server/`) — JWT auth, RBAC, validation, logging
- **Supabase** (PostgreSQL + Auth + Storage + Realtime) — production rejimida ixtiyoriy

---

## 🏗 Production-ready arxitektura (v2.0)

Loyiha endi to'liq production tuzilishga ega bo'lib, **eski funksionallik o'zgarmagan holda** quyidagilar qo'shildi:

```
server/
├── index.js              ← Asosiy Express server (xavfsizlik, logging, routerlar)
├── config/env.js         ← Markazlashtirilgan environment konfiguratsiya
├── middleware/
│   ├── auth.js            ← JWT autentifikatsiya
│   ├── rbac.js             ← Role-Based Access Control (DIREKTOR/ADMIN/TEACHER)
│   ├── validate.js         ← Zod validatsiya
│   ├── errorHandler.js     ← Markazlashtirilgan xato boshqaruvi
│   └── requestLogger.js    ← HTTP so'rovlar logi
├── routes/
│   ├── auth.routes.js      ← /api/auth/login, /logout, /me
│   ├── students.routes.js  ← /api/v1/students (pagination, search, filter, CRUD)
│   ├── export.routes.js    ← /api/v1/export/*.xlsx, *.pdf
│   ├── audit.routes.js     ← /api/v1/audit-logs
│   ├── telegram.routes.js  ← Eski Telegram integratsiyasi (o'zgarishsiz)
│   └── legacyData.routes.js← Eski /api/sync, /api/data, /api/settings (o'zgarishsiz)
├── lib/
│   ├── supabaseAdmin.js    ← Supabase server-client (service role)
│   └── jsonDb.js           ← Local JSON-fayl fallback (Supabase sozlanmaganda)
├── utils/
│   ├── logger.js            ← Winston logger (logs/*.log)
│   ├── pagination.js        ← Pagination/search/filter helper
│   ├── audit.js              ← Audit-log yozish (Supabase yoki JSON fallback)
│   └── ApiError.js           ← Standart xato klassi
└── validation/schemas.js    ← Zod sxemalar

supabase/
└── migrations/0001_init_schema.sql  ← To'liq PostgreSQL sxema + RLS siyosatlari + audit trigger

src/lib/
├── supabase/client.ts   ← Brauzer Supabase clienti (sozlanmasa null qaytaradi)
├── supabase/types.ts    ← Database tiplari
├── api/client.ts        ← JWT bilan ishlovchi fetch wrapper
└── export/{excel,pdf}.ts← Excel/PDF eksport funksiyalari (O'quvchilar/To'lovlar sahifalariga ulangan)
```

### Demo rejim vs Production rejim

Loyiha ikkita rejimda ishlay oladi:

1. **Demo rejim (standart)** — `SUPABASE_URL` bo'sh bo'lsa, tizim avvalgidek `localStorage` + `db.json` fayl bilan ishlайveradi. Hech narsa buzilmaydi.
2. **Production rejim** — `.env` faylga Supabase ma'lumotlarini kiritib, `supabase/migrations/0001_init_schema.sql` ni Supabase SQL Editor orqali ishga tushirsangiz, tizim PostgreSQL + Auth + RLS + Realtime bilan ishlay boshlaydi.

### Xavfsizlik qo'shimchalari

- **JWT autentifikatsiya** — `/api/auth/login` qisqa muddatli access token va refresh token qaytaradi
- **RBAC** — har bir API endpoint `DIREKTOR / ADMIN / TEACHER` rollariga qarab cheklangan
- **Row Level Security** — Supabase jadvallarida filial (branch) va rol bo'yicha avtomatik cheklov
- **Audit Logs** — har bir create/update/delete/login/export amali `audit_logs` jadvaliga yoziladi
- **Rate limiting** — `/api/auth/login` uchun qattiqroq, umumiy `/api` uchun standart limit
- **Helmet + CORS + compression** — standart HTTP xavfsizlik sarlavhalari
- **Zod validatsiya** — barcha yangi endpointlarda kiruvchi ma'lumotlar tekshiriladi
- **Markazlashtirilgan logging** — Winston orqali `logs/error.log`, `logs/combined.log`

### Excel/PDF eksport

`O'quvchilar` va `To'lovlar` sahifalarida endi **📊 Excel** va **📄 PDF** tugmalari mavjud (joriy filtrlangan ro'yxat asosida). Backend orqali to'liq hisobotlar uchun:

```
GET /api/v1/export/students.xlsx
GET /api/v1/export/payments.pdf
```

### Ko'p filiallilik (multi-branch)

`supabase/migrations/0001_init_schema.sql` da `branches` jadvali va har bir asosiy jadvalda `branch_id` ustuni mavjud. `DIREKTOR` barcha filiallarni, `ADMIN`/`TEACHER` esa faqat o'z filialini ko'radi (RLS orqali avtomatik).

### O'rnatish (production)

```bash
npm install
cp .env.example .env   # qiymatlarni to'ldiring
npm run build
npm start
```

Supabase yoqilganda, frontend ham `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` orqali ulanadi (`src/lib/supabase/client.ts`).

Batafsil migratsiya yo'riqnomasi uchun `MIGRATION.md` faylga qarang.

