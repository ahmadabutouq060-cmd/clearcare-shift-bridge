import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";
import { CaseCard } from "@/components/case-card";
import { AccountGate, ClinicalShell, EmptyState, PageHeading } from "@/components/clinical-shell";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDashboard } from "@/hooks/use-dashboard";
import { CASE_TYPES, DIFFICULTIES, PASS_MARK, meta } from "@/lib/clinical";
import { useI18n, useLabel } from "@/lib/i18n";

const search = z.object({
  q: z.string().optional(),
  specialty: z.string().optional(),
  level: z.string().optional(),
  topic: z.string().optional(),
  type: z.string().optional(),
  status: z.string().optional(),
});
type Filters = z.infer<typeof search>;

export const Route = createFileRoute("/cases/")({
  validateSearch: search,
  component: Page,
  head: () => meta("Learn Through Cases", "Search doctor-approved dental cases by specialty, difficulty, topic and case type, then practise with each case's virtual patient."),
});

function Page() {
  const { tr } = useI18n();
  return (
    <ClinicalShell title={tr("Learn Through Cases", "تعلّم عبر الحالات")}>
      <PageHeading eyebrow={tr("CASE LIBRARY", "مكتبة الحالات")} title={tr("Learn Through Cases", "تعلّم عبر الحالات")} description={tr("Every case here has its own virtual patient and has been reviewed, approved and published by a doctor at your university.", "لكل حالة هنا مريضها الافتراضي، وقد راجعها واعتمدها ونشرها طبيب في جامعتك.")} />
      <AccountGate>
        <Library />
      </AccountGate>
    </ClinicalShell>
  );
}

const STATUSES = ["not_started", "in_progress", "completed", "to_revisit"] as const;

function Library() {
  const { tr } = useI18n();
  const label = useLabel();
  const data = useDashboard();
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (key: keyof Filters, value: string) =>
    navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value && value !== "all") next[key] = value;
        else delete next[key];
        return next;
      },
    });
  const statusOf = (caseId: string) => {
    const list = data.attempts.filter((a) => a.case_id === caseId);
    if (!list.length) return "not_started";
    if (list.some((a) => a.status !== "Completed")) return "in_progress";
    const best = Math.max(...list.map((a) => a.score ?? 0));
    return best < PASS_MARK ? "to_revisit" : "completed";
  };
  const statusLabel: Record<(typeof STATUSES)[number], string> = {
    not_started: tr("Not started", "لم تبدأ"),
    in_progress: tr("In progress", "جارية"),
    completed: tr("Completed", "مكتملة"),
    to_revisit: tr(`To revisit (below ${PASS_MARK})`, `تحتاج إعادة (أقل من ${PASS_MARK})`),
  };
  const specialties = [...new Set(data.cases.map((c) => c.specialty))].sort();
  const topics = [...new Set(data.cases.map((c) => c.topic).filter(Boolean))].sort();
  const q = (filters.q ?? "").trim().toLowerCase();
  const shown = data.cases.filter(
    (c) =>
      (!filters.specialty || c.specialty === filters.specialty) &&
      (!filters.level || c.difficulty === filters.level) &&
      (!filters.topic || c.topic === filters.topic) &&
      (!filters.type || c.case_type === filters.type) &&
      (!filters.status || statusOf(c.id) === filters.status) &&
      (!q || [c.title, c.title_ar, c.summary, c.summary_ar, c.topic, c.specialty, c.patient.name, c.patient.name_ar, c.patient.chiefComplaint, c.patient.chiefComplaint_ar].some((t) => t.toLowerCase().includes(q))),
  );
  const active = Object.values(filters).some(Boolean);
  const pick = (key: keyof Filters, name: string, options: { value: string; text: string }[]) => (
    <Select value={filters[key] ?? "all"} onValueChange={(v) => set(key, v)}>
      <SelectTrigger aria-label={name} className="bg-card">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{name}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  return (
    <>
      <div className="mb-6 grid gap-3">
        <div className="relative">
          <Search size={16} className="muted pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" />
          <input type="search" className="select-input !ps-9" aria-label={tr("Search cases", "ابحث في الحالات")} placeholder={tr("Search by title, topic, complaint or patient…", "ابحث بالعنوان أو الموضوع أو الشكوى أو اسم المريض…")} value={filters.q ?? ""} onChange={(e) => set("q", e.target.value)} dir="auto" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {pick("specialty", tr("All specialties", "كل التخصصات"), specialties.map((s) => ({ value: s, text: label(s) })))}
          {pick("level", tr("All levels", "كل المستويات"), DIFFICULTIES.map((d) => ({ value: d, text: label(d) })))}
          {pick("topic", tr("All topics", "كل المواضيع"), topics.map((t) => ({ value: t, text: t })))}
          {pick("type", tr("All case types", "كل أنواع الحالات"), CASE_TYPES.map((t) => ({ value: t, text: label(t) })))}
          {pick("status", tr("Any progress", "كل حالات التقدّم"), STATUSES.map((s) => ({ value: s, text: statusLabel[s] })))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="muted text-xs" role="status">
            {tr(`${shown.length} of ${data.cases.length} cases`, `${shown.length} من ${data.cases.length} حالة`)}
          </span>
          {active && (
            <button className="text-button" onClick={() => navigate({ to: ".", search: {}, replace: true })}>
              {tr("Clear filters", "مسح عوامل التصفية")}
            </button>
          )}
        </div>
      </div>
      {shown.length ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const scores = data.attempts.filter((a) => a.case_id === c.id);
            const done = scores.filter((a) => a.score != null).map((a) => a.score ?? 0);
            const status = statusOf(c.id);
            return <CaseCard key={c.id} clinicalCase={c} attempts={scores.length} best={done.length ? Math.max(...done) : null} badge={status === "not_started" ? undefined : statusLabel[status]} />;
          })}
        </div>
      ) : (
        <EmptyState
          title={data.cases.length ? tr("No cases match", "لا توجد حالات مطابقة") : tr("No published cases yet", "لا توجد حالات منشورة بعد")}
          description={data.cases.length ? tr("Change or clear the filters.", "غيّر عوامل التصفية أو امسحها.") : tr("Cases appear here once a doctor at your university approves and publishes them.", "تظهر الحالات هنا بعد أن يعتمدها وينشرها طبيب في جامعتك.")}
        />
      )}
    </>
  );
}
