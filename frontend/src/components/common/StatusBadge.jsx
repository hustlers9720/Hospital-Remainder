const styles = {
  scheduled: "bg-amber-100 text-amber-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  completed: "bg-slate-200 text-slate-700",
  cancelled: "bg-rose-100 text-rose-700",
  rejected: "bg-rose-100 text-rose-700",
  pending: "bg-sky-100 text-sky-800",
  sent: "bg-emerald-100 text-emerald-800",
  failed: "bg-rose-100 text-rose-700",
  skipped: "bg-slate-100 text-slate-600",
};

export function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();
  return (
    <span className={`status-badge ${styles[key] || "bg-slate-100 text-slate-700"}`}>
      <span className="status-dot" aria-hidden="true" />
      {key.replaceAll("_", " ")}
    </span>
  );
}
