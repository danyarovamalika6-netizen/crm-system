// ─── View-model types ───────────────────────────────────────────────────────
// These mirror the shapes the UI (App.tsx) has always worked with (Uzbek
// field names, kept as-is so the UI/JSX did not need to change), but `id`
// and every foreign-key field is now a Supabase `uuid` string instead of a
// locally-incrementing number.

export type Role = "DIREKTOR" | "ADMIN" | "TEACHER";
export type TolovHolati = "TOLANGAN" | "TOLANMAGAN" | "QISMAN";
export type DavomatHolat = "keldi" | "kelmadi" | "kech";

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: Role;
  oqituvchiIsm?: string;
  oylik?: number;
  oylikSanasi?: string;
}

export interface Guruh {
  id: string;
  nom: string;
  fan: string;
  oqituvchi: string;
  jadval: string;
  telegramChatId?: string;
}

export interface Oquvchi {
  id: string;
  ism: string;
  tel: string;
  guruhId: string;
  oylikTolov: number;
  tolanganSumma: number;
  tolovHolati: TolovHolati;
  tolovSanasi: string | null;
}

export interface Tolov {
  id: string;
  oquvchiId: string;
  oquvchiIsm: string;
  summa: number;
  sana: string;
  vaqt: string;
  adminIsm: string;
}

export interface DavomatYozuv {
  oquvchiId: string;
  holat: DavomatHolat;
}

export interface Davomat {
  id: string;
  guruhId: string;
  sana: string;
  yozuvlar: DavomatYozuv[];
}

export interface Xarajat {
  id: string;
  sarlavha: string;
  summa: number;
  sana: string;
  kategoriya: string;
  izoh: string;
}

export interface Xabar {
  id: string;
  sarlavha: string;
  matn: string;
  sana: string;
  oqilgan: boolean;
}

export interface Xodim {
  id: string;
  ism: string;
  username: string;
  password: string;
  fan?: string;
  tel?: string;
  foiz: number;
}

export interface AcademySettings {
  nom?: string;
  manzil?: string;
  tel?: string;
  logo?: string;
  botToken?: string;
  adminChatId?: string;
}

export interface AppData {
  guruhlar: Guruh[];
  oquvchilar: Oquvchi[];
  tolovlar: Tolov[];
  davomatlar: Davomat[];
  xarajatlar: Xarajat[];
  xabarlar: Xabar[];
  xodimlar: Xodim[];
  foizlar: Record<string, number>;
  academy: AcademySettings;
}

export const EMPTY_APP_DATA: AppData = {
  guruhlar: [],
  oquvchilar: [],
  tolovlar: [],
  davomatlar: [],
  xarajatlar: [],
  xabarlar: [],
  xodimlar: [],
  foizlar: {},
  academy: {},
};
