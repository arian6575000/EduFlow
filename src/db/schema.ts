// SQLite schema + migrations (tracked with PRAGMA user_version).
// Everything that talks to SQLite goes through the small `Db` interface so the same code runs on expo-sqlite (app) and node:sqlite (tests).
// To change the schema: APPEND a new SQL string to MIGRATIONS. Never edit an existing one.

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: any[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, params?: any[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: any[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/** Tables in dependency order (parents first). Used by backup / restore. `settings` holds the institute configuration. */
export const TABLES = [
  'settings', 'sessions', 'staff', 'fee_plans', 'fee_plan_items', 'units', 'subjects', 'unit_subjects', 'students', 'enrollments',
  'fee_discounts', 'fee_charges', 'payments', 'payment_allocs', 'attendance', 'exams', 'exam_subjects', 'marks',
  'staff_attendance', 'salary_records', 'timetable', 'incomes', 'expenses', 'homework', 'homework_status', 'announcements', 'events', 'certificates', 'activity',
] as const;

const MIGRATIONS: string[] = [
  // v1 — initial schema
  `
  CREATE TABLE settings (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);

  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL DEFAULT '',
    is_current INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'teacher',
    phone TEXT NOT NULL DEFAULT '',
    cnic TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    join_date TEXT NOT NULL DEFAULT '',
    salary REAL NOT NULL DEFAULT 0,
    responsibilities TEXT NOT NULL DEFAULT '',
    photo TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE fee_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE fee_plan_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id INTEGER NOT NULL REFERENCES fee_plans(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'tuition',
    amount REAL NOT NULL DEFAULT 0,
    frequency TEXT NOT NULL DEFAULT 'monthly',
    installments INTEGER NOT NULL DEFAULT 1,
    interval_months INTEGER NOT NULL DEFAULT 1,
    due_day INTEGER NOT NULL DEFAULT 10
  );
  CREATE INDEX idx_plan_items_plan ON fee_plan_items(plan_id);

  CREATE TABLE units (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL DEFAULT 'parent',
    name TEXT NOT NULL,
    parent_id INTEGER REFERENCES units(id) ON DELETE CASCADE,
    teacher_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    fee_plan_id INTEGER REFERENCES fee_plans(id) ON DELETE SET NULL,
    capacity INTEGER NOT NULL DEFAULT 0,
    timing TEXT NOT NULL DEFAULT '',
    room TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_units_parent ON units(parent_id);

  CREATE TABLE subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE unit_subjects (
    unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    PRIMARY KEY (unit_id, subject_id)
  );

  CREATE TABLE students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reg_no TEXT NOT NULL,
    name TEXT NOT NULL,
    gender TEXT NOT NULL DEFAULT '',
    dob TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    guardian_name TEXT NOT NULL DEFAULT '',
    guardian_relation TEXT NOT NULL DEFAULT '',
    guardian_phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    photo TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    admission_date TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '{}',
    notes TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX idx_students_reg ON students(reg_no);
  CREATE INDEX idx_students_name ON students(name COLLATE NOCASE);
  CREATE INDEX idx_students_status ON students(status);

  CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    unit_id INTEGER NOT NULL REFERENCES units(id),
    session_id INTEGER REFERENCES sessions(id) ON DELETE SET NULL,
    roll_no TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    fee_plan_id INTEGER REFERENCES fee_plans(id) ON DELETE SET NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_enr_student ON enrollments(student_id);
  CREATE INDEX idx_enr_unit ON enrollments(unit_id, status);

  CREATE TABLE fee_discounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'discount',
    mode TEXT NOT NULL DEFAULT 'fixed',
    value REAL NOT NULL DEFAULT 0,
    applies_to TEXT NOT NULL DEFAULT 'tuition',
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_disc_student ON fee_discounts(student_id);

  CREATE TABLE fee_charges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    enrollment_id INTEGER REFERENCES enrollments(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'tuition',
    period TEXT NOT NULL DEFAULT '',
    gross REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    net REAL NOT NULL DEFAULT 0,
    paid REAL NOT NULL DEFAULT 0,
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_charges_student ON fee_charges(student_id, status);
  CREATE INDEX idx_charges_due ON fee_charges(due_date);
  CREATE UNIQUE INDEX idx_charges_unique ON fee_charges(enrollment_id, title, period) WHERE period != '' AND enrollment_id IS NOT NULL;

  CREATE TABLE payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt_no TEXT NOT NULL,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    amount REAL NOT NULL,
    method TEXT NOT NULL DEFAULT 'cash',
    reference TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX idx_pay_receipt ON payments(receipt_no);
  CREATE INDEX idx_pay_student ON payments(student_id);
  CREATE INDEX idx_pay_date ON payments(date);
  CREATE TABLE payment_allocs (
    payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    charge_id INTEGER NOT NULL REFERENCES fee_charges(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    PRIMARY KEY (payment_id, charge_id)
  );

  CREATE TABLE attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT ''
  );
  CREATE UNIQUE INDEX idx_att_unique ON attendance(unit_id, student_id, date);
  CREATE INDEX idx_att_date ON attendance(date);
  CREATE INDEX idx_att_student ON attendance(student_id, date);

  CREATE TABLE exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'exam',
    session_id INTEGER REFERENCES sessions(id) ON DELETE SET NULL,
    unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_exams_unit ON exams(unit_id);
  CREATE TABLE exam_subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    max_marks REAL NOT NULL DEFAULT 100,
    pass_marks REAL NOT NULL DEFAULT 40,
    exam_date TEXT NOT NULL DEFAULT ''
  );
  CREATE UNIQUE INDEX idx_exsub_unique ON exam_subjects(exam_id, subject_id);
  CREATE TABLE marks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_subject_id INTEGER NOT NULL REFERENCES exam_subjects(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    obtained REAL,
    absent INTEGER NOT NULL DEFAULT 0
  );
  CREATE UNIQUE INDEX idx_marks_unique ON marks(exam_subject_id, student_id);

  CREATE TABLE staff_attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL
  );
  CREATE UNIQUE INDEX idx_staff_att ON staff_attendance(staff_id, date);
  CREATE TABLE salary_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    base REAL NOT NULL DEFAULT 0,
    allowance REAL NOT NULL DEFAULT 0,
    deduction REAL NOT NULL DEFAULT 0,
    net REAL NOT NULL DEFAULT 0,
    paid_date TEXT NOT NULL DEFAULT '',
    method TEXT NOT NULL DEFAULT 'cash',
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX idx_salary_unique ON salary_records(staff_id, month);

  CREATE TABLE timetable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    staff_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    weekday INTEGER NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL DEFAULT '',
    room TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX idx_tt_day ON timetable(weekday);

  CREATE TABLE incomes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    amount REAL NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_incomes_date ON incomes(date);
  CREATE TABLE expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    amount REAL NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_expenses_date ON expenses(date);

  CREATE TABLE homework (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    assigned_date TEXT NOT NULL,
    due_date TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE homework_status (
    homework_id INTEGER NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    done INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (homework_id, student_id)
  );

  CREATE TABLE announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    audience TEXT NOT NULL DEFAULT 'all',
    date TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'event',
    date TEXT NOT NULL,
    end_date TEXT NOT NULL DEFAULT '',
    time TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX idx_events_date ON events(date);
  CREATE TABLE certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial TEXT NOT NULL,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    issue_date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX idx_cert_serial ON certificates(serial);

  CREATE TABLE activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    ref TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX idx_activity_ts ON activity(ts);
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(db: Db): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let v = row?.user_version ?? 0;
  if (v > MIGRATIONS.length) throw new Error('This database was created by a newer version of the app.');
  while (v < MIGRATIONS.length) {
    const sql = MIGRATIONS[v];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${v + 1};`);
    });
    v++;
  }
}
