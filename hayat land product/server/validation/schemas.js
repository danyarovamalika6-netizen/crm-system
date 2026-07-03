import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(2, "Login juda qisqa"),
  password: z.string().min(4, "Parol juda qisqa"),
});

export const studentCreateSchema = z.object({
  ism: z.string().min(2, "Ism kiritilishi shart"),
  tel: z.string().optional().default(""),
  guruhId: z.union([z.string(), z.number()]),
  oylikTolov: z.union([z.string(), z.number()]).optional().default(0),
});

export const studentUpdateSchema = studentCreateSchema.partial();

export const paymentCreateSchema = z.object({
  oquvchiId: z.union([z.string(), z.number()]),
  summa: z.union([z.string(), z.number()]).refine((v) => Number(v) > 0, "Summa musbat bo'lishi kerak"),
  sana: z.string().optional(),
  vaqt: z.string().optional(),
});

export const groupCreateSchema = z.object({
  nom: z.string().min(2),
  fan: z.string().min(2),
  oqituvchi: z.string().min(2),
  jadval: z.string().optional().default(""),
  telegramChatId: z.string().optional(),
});

export const expenseCreateSchema = z.object({
  sarlavha: z.string().min(2),
  summa: z.union([z.string(), z.number()]),
  sana: z.string().optional(),
  kategoriya: z.string().min(2),
  izoh: z.string().optional().default(""),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
  guruhId: z.union([z.string(), z.number()]).optional(),
  tolovHolati: z.string().optional(),
  branchId: z.string().optional(),
});
