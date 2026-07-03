// Hand-written types mirroring supabase/migrations/0001_init_schema.sql.
// Regenerate with `npx supabase gen types typescript` once the project is linked,
// and this file can be safely overwritten — the shape is kept compatible.

export type UserRole = "DIREKTOR" | "ADMIN" | "TEACHER";
export type PaymentStatus = "TOLANGAN" | "TOLANMAGAN" | "QISMAN";
export type AttendanceStatus = "keldi" | "kelmadi" | "kech";
export type AuditAction = "INSERT" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "EXPORT";

export interface Branch {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  branch_id: string | null;
  full_name: string;
  username: string;
  role: UserRole;
  teacher_name: string | null;
  monthly_salary: number | null;
  salary_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  branch_id: string;
  name: string;
  subject: string;
  teacher_id: string | null;
  teacher_name: string | null;
  schedule: string | null;
  telegram_chat_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  branch_id: string;
  group_id: string | null;
  full_name: string;
  phone: string | null;
  monthly_fee: number;
  paid_amount: number;
  payment_status: PaymentStatus;
  payment_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  branch_id: string;
  student_id: string;
  amount: number;
  paid_at: string;
  paid_time: string;
  recorded_by: string | null;
  recorded_by_name: string | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  branch_id: string;
  group_id: string;
  date: string;
  created_by: string | null;
  created_at: string;
}

export interface AttendanceEntry {
  id: string;
  attendance_id: string;
  student_id: string;
  status: AttendanceStatus;
}

export interface Expense {
  id: string;
  branch_id: string;
  title: string;
  amount: number;
  expense_date: string;
  category: string;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface MessageRow {
  id: string;
  branch_id: string | null;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface TeacherPercentage {
  id: string;
  branch_id: string;
  teacher_id: string | null;
  teacher_name: string;
  percent: number;
  updated_at: string;
}

export interface Staff {
  id: string;
  branch_id: string;
  full_name: string;
  username: string;
  password: string;
  subject: string | null;
  phone: string | null;
  percent: number;
  created_at: string;
  updated_at: string;
}

export interface AppStateRow {
  key: string;
  value: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  branch_id: string | null;
  actor_id: string | null;
  actor_name: string | null;
  action: AuditAction;
  table_name: string;
  record_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

// Minimal `Database` shape so `createClient<Database>` type-checks.
// Extend per-table `Row/Insert/Update` definitions as the schema evolves.
export interface Database {
  public: {
    Tables: {
      branches: { Row: Branch; Insert: Partial<Branch>; Update: Partial<Branch> };
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      groups: { Row: Group; Insert: Partial<Group>; Update: Partial<Group> };
      students: { Row: Student; Insert: Partial<Student>; Update: Partial<Student> };
      payments: { Row: Payment; Insert: Partial<Payment>; Update: Partial<Payment> };
      attendance_records: { Row: AttendanceRecord; Insert: Partial<AttendanceRecord>; Update: Partial<AttendanceRecord> };
      attendance_entries: { Row: AttendanceEntry; Insert: Partial<AttendanceEntry>; Update: Partial<AttendanceEntry> };
      expenses: { Row: Expense; Insert: Partial<Expense>; Update: Partial<Expense> };
      messages: { Row: MessageRow; Insert: Partial<MessageRow>; Update: Partial<MessageRow> };
      teacher_percentages: { Row: TeacherPercentage; Insert: Partial<TeacherPercentage>; Update: Partial<TeacherPercentage> };
      audit_logs: { Row: AuditLog; Insert: Partial<AuditLog>; Update: Partial<AuditLog> };
      staff: { Row: Staff; Insert: Partial<Staff>; Update: Partial<Staff> };
      app_state: { Row: AppStateRow; Insert: Partial<AppStateRow>; Update: Partial<AppStateRow> };
    };
  };
}
