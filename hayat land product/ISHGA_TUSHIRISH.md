# 🚀 Hayat Land Academy — Ishga tushirish yo'riqnomasi

## 1-qadam: Telegram Bot yaratish

1. Telegramda **@BotFather** ni oching
2. `/newbot` yozing
3. Bot nomini bering (masalan: `Hayat Land Bot`)
4. Username bering (masalan: `hayatland_bot`)
5. **Token** olinadi → uni saqlab qo'ying

## 2-qadam: Admin guruh Chat ID olish

1. Telegram guruh yarating yoki mavjudini oching
2. Botni guruhga admin sifatida qo'shing
3. Guruhda biron xabar yozing
4. Brauzerda oching:
   ```
   https://api.telegram.org/bot<TOKEN>/getUpdates
   ```
5. `"chat":{"id": -1001234567890}` — bu sizning Chat ID

## 3-qadam: .env fayl yaratish

Loyiha papkasida `.env` fayl yarating (`.env.example` dan nusxa oling):

```
TELEGRAM_BOT_TOKEN=7123456789:AAF...your_token_here
TELEGRAM_ADMIN_CHAT_ID=-1001234567890
PORT=3000
```

## 4-qadam: VS Code da ishga tushirish

```bash
# 1. Paketlarni o'rnatish
npm install

# 2. React saytini build qilish
npm run build

# 3. Serverni ishga tushirish
npm start
```

Brauzerda oching: **http://localhost:3000**

## 5-qadam: Development rejimida ishlash (ikki terminal)

**Terminal 1** (Backend):
```bash
node server.js
```

**Terminal 2** (Frontend dev server):
```bash
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:3000

## 6-qadam: Guruhga Telegram Chat ID biriktirish

1. CRM ga kiring → **Guruhlar** sahifasiga o'ting
2. Kerakli guruhni tahrirlang
3. **Telegram Chat ID** maydoniga guruh ID sini kiriting
4. Saqlang

Endi o'qituvchi davomat qilganda **"📤 Telegramga yuborish"** tugmasi paydo bo'ladi!

## 7-qadam: Railway.app ga deploy (bepul hosting)

1. [railway.app](https://railway.app) ga kiring (GitHub bilan)
2. **New Project → Deploy from GitHub repo**
3. Loyihani tanlang
4. **Variables** bo'limida `.env` dagi tokenlarni kiriting:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_ADMIN_CHAT_ID`
5. **Deploy** tugmasini bosing — avtomatik ishlaydi!

## Xususiyatlar

| Funksiya | Holati |
|---------|--------|
| ✅ To'lov → Admin guruhiga xabar | Ishlaydi |
| ✅ Davomat → Guruh Telegramiga xabar | Ishlaydi |
| ✅ Oylik hisobot → Telegramga | Ishlaydi |
| ✅ Guruhga maxsus xabar yuborish | Ishlaydi |
| ✅ Bot token va Chat ID sozlamalardan | Ishlaydi |

## Muammo bo'lsa

- **Bot xabar yubormayapti**: Bot guruhga admin sifatida qo'shilganmi?
- **Chat ID noto'g'ri**: Manfiy son bo'lishi kerak (masalan: -1001234567890)
- **Server ishlamayapti**: `npm install` va `npm run build` qilinganmi?
