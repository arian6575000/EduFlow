// Row types (snake_case, exactly as stored).
export interface SessionRow { id: number; name: string; start_date: string; end_date: string; is_current: number; created_at: number }
export interface UnitRow { id: number; kind: 'parent' | 'child'; name: string; parent_id: number | null; teacher_id: number | null; fee_plan_id: number | null; capacity: number; timing: string; room: string; active: number; created_at: number }
export interface UnitView extends UnitRow { parent_name: string | null; label: string; student_count: number; teacher_name: string | null }
export interface SubjectRow { id: number; name: string; code: string; active: number; created_at: number }
export interface StudentRow {
  id: number; reg_no: string; name: string; gender: string; dob: string; phone: string; guardian_name: string; guardian_relation: string; guardian_phone: string;
  address: string; photo: string; status: string; admission_date: string; extra: string; notes: string; created_at: number; updated_at: number;
}
export interface StudentListItem extends StudentRow { unit_labels: string; balance: number }
export interface EnrollmentRow { id: number; student_id: number; unit_id: number; session_id: number | null; roll_no: string; start_date: string; end_date: string; status: string; fee_plan_id: number | null; note: string; created_at: number }
export interface EnrollmentView extends EnrollmentRow { unit_label: string; session_name: string | null }
export interface StaffRow { id: number; name: string; role: string; phone: string; cnic: string; address: string; join_date: string; salary: number; responsibilities: string; photo: string; status: string; created_at: number }
export interface FeePlanItemRow { id: number; plan_id: number; position: number; title: string; kind: string; amount: number; frequency: string; installments: number; interval_months: number; due_day: number }
export interface FeePlanRow { id: number; name: string; description: string; active: number; created_at: number }
export interface FeePlanView extends FeePlanRow { items: FeePlanItemRow[] }
export interface DiscountRow { id: number; student_id: number; title: string; kind: 'discount' | 'scholarship'; mode: 'fixed' | 'percent'; value: number; applies_to: 'tuition' | 'all'; active: number; created_at: number }
export interface ChargeRow { id: number; student_id: number; enrollment_id: number | null; title: string; kind: string; period: string; gross: number; discount: number; net: number; paid: number; due_date: string; status: string; note: string; created_at: number }
export interface PaymentRow { id: number; receipt_no: string; student_id: number; date: string; amount: number; method: string; reference: string; note: string; created_at: number }
export interface PaymentView extends PaymentRow { student_name: string; reg_no: string }
export interface AttendanceRow { id: number; unit_id: number; student_id: number; date: string; status: string; note: string }
export interface ExamRow { id: number; name: string; kind: string; session_id: number | null; unit_id: number; start_date: string; end_date: string; created_at: number }
export interface ExamView extends ExamRow { unit_label: string; subject_count: number }
export interface ExamSubjectView { id: number; exam_id: number; subject_id: number; max_marks: number; pass_marks: number; exam_date: string; name: string }
export interface SalaryRow { id: number; staff_id: number; month: string; base: number; allowance: number; deduction: number; net: number; paid_date: string; method: string; note: string; created_at: number }
export interface TimetableRow { id: number; unit_id: number; subject_id: number | null; staff_id: number | null; weekday: number; start_time: string; end_time: string; room: string }
export interface TimetableView extends TimetableRow { unit_label: string; subject_name: string | null; staff_name: string | null }
export interface MoneyRow { id: number; date: string; category: string; amount: number; note: string; created_at: number }
export interface HomeworkRow { id: number; unit_id: number; subject_id: number | null; title: string; description: string; assigned_date: string; due_date: string; created_at: number }
export interface AnnouncementRow { id: number; title: string; body: string; audience: string; date: string; pinned: number; created_at: number }
export interface EventRow { id: number; title: string; kind: string; date: string; end_date: string; time: string; location: string; note: string; created_at: number }
export interface CertificateRow { id: number; serial: string; student_id: number; kind: string; title: string; issue_date: string; note: string; created_at: number }
export interface ActivityRow { id: number; ts: number; kind: string; text: string; ref: string }
