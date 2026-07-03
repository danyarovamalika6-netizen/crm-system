# ✅ Supabase migratsiyasi — bajarildi

Ilova endi **localStorage o'rniga to'liq Supabase (PostgreSQL)** bilan ishlaydi.
UI o'zgarmadi — faqat ma'lumotlar qayerda saqlanishi o'zgardi.

## Nima o'zgardi

- `src/App.tsx` ichidagi `loadData()`/`saveData()` (localStorage) butunlay olib
  tashlandi. Barcha CRUD amallar endi `src/lib/data/api.ts` orqali to'g'ridan-to'g'ri
  Supabase'ga (`src/lib/supabase/client.ts`) yoziladi/o'qiladi.
- Yangi migratsiya: `supabase/migrations/0003_frontend_migration.sql`
  - `staff` jadvali (dinamik qo'shiladigan o'qituvchi/xodim hisoblari — ilgari
    `xodimlar` massivi localStorage'da saqlanardi)
  - `attendance_entries` jadvaliga `(attendance_id, student_id)` bo'yicha
    unique constraint (davomatni `upsert` qilish uchun)
  - `anon` kalit bilan ishlaydigan brauzer clienti uchun ruxsat beruvchi RLS
    siyosatlari (pastda "Xavfsizlik" bo'limiga qarang)
- Login sessiyasi (`kim tizimga kirgan`) endi `sessionStorage`'da saqlanadi —
  bu `localStorage` emas (yopilganda tozalanadi), lekin sahifa yangilanganda
  qayta kirishni talab qilmaydi.
- Akademiya sozlamalari (logo, manzil, telefon, Telegram bot tokeni) —
  ilgari `hayatland_academy` localStorage kaliti — endi `app_state` jadvalida
  (`0002_legacy_state.sql`da yaratilgan) saqlanadi.
- `id` maydonlari butun sonlardan Supabase `uuid` satrlariga o'zgardi
  (`src/lib/data/types.ts`).

## O'rnatish

1. **SQL migratsiyalarni ishga tushiring** — Supabase Dashboard → SQL Editor'da,
   tartib bilan:
   - `supabase/migrations/0001_init_schema.sql`
   - `supabase/migrations/0002_legacy_state.sql`
   - `supabase/migrations/0003_frontend_migration.sql` ⭐ (yangi)

   Yoki CLI orqali: `supabase link --project-ref <ref> && supabase db push`

2. **`.env`** faylida `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` to'ldirilganligiga
   ishonch hosil qiling (loyihada allaqachon mavjud).

3. **`npm install`** — o'z operatsion tizimingizga mos native paketlarni
   (masalan, `@rollup/rollup-linux-x64-gnu` yoki `-darwin-` / `-win32-`)
   yuklab olish uchun shart. Ushbu arxivdagi `node_modules` Windows'da
   yig'ilgan bo'lishi mumkin — boshqa OS'da build qilishdan oldin albatta
   `npm install` qiling.

4. **`npm run build`** — `tsc -b && vite build`. TypeScript xatosiz o'tishi
   tekshirildi.

## Xavfsizlik haqida muhim eslatma

Ilova o'zining oddiy username/parol autentifikatsiyasidan foydalanadi
(Supabase Auth emas). Shu sababli brauzer `anon` kaliti bilan ishlaydi va
`0003` migratsiyasi jadvallarga **hamma uchun ochiq** (`to anon, authenticated
using (true)`) siyosatlar qo'shadi — bu asl `localStorage` versiyasi bilan bir
xil xavfsizlik darajasi (ma'lumotlar himoyalanmagan holda brauzerga bog'liq
edi), lekin haqiqiy production muhitida buni qattiqlashtirish tavsiya etiladi:

- Supabase Auth (email/parol yoki magic link) ga o'tish
- `profiles` jadvali orqali `auth.uid()`ga asoslangan RLS siyosatlaridan
  foydalanish (bular `0001_init_schema.sql`da allaqachon yozilgan, faqat
  hozircha ishlatilmayapti)
- Yoki barcha yozish amallarini `server/` (Express + service-role key) orqali
  o'tkazish va frontendga faqat `anon` `select` huquqini qoldirish

## Tekshirish ro'yxati

- [x] `localStorage` ishlatilishi butunlay olib tashlandi (`src/App.tsx`,
      `src/lib/api/client.ts`)
- [x] Barcha CRUD sahifalari (Guruhlar, O'quvchilar, To'lovlar, Davomat,
      Xarajatlar, Xabarlar, O'qituvchilar, Sozlamalar) Supabase orqali ishlaydi
- [x] `npx tsc -b --noEmit` — 0 xato
- [ ] `supabase/migrations/0003_frontend_migration.sql` sizning Supabase
      loyihangizda ishga tushirilishi kerak (yuqoriga qarang)
- [ ] `npm install` — o'z platformangizga mos native paketlarni olish uchun
