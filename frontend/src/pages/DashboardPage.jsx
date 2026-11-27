import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppointmentGroup } from "../components/appointments/AppointmentGroup";

export default function DashboardPage() {
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    return Promise.all([api.get("/appointments"), api.get("/reminders")]).then(([appointmentsData, remindersData]) => {
      setAppointments(appointmentsData.appointments);
      setReminders(remindersData.reminders);
    });
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function runReminders() {
    try {
      const result = await api.post("/reminders/run");
      await load();
      toast.success(`Reminders checked. Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}.`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const groups = useMemo(() => {
    const upcoming = appointments.filter(
      (item) => ["scheduled", "confirmed"].includes(item.status) && new Date(item.startsAt).getTime() >= Date.now() - 3600000,
    );
    const completed = appointments.filter((item) => item.status === "completed");
    const cancelled = appointments.filter((item) => ["cancelled", "rejected"].includes(item.status));
    return { upcoming, completed, cancelled };
  }, [appointments]);

  if (loading) return <div className="state-note">Loading visits…</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Patient</p>
          <h1 className="page-title mt-3">Patient dashboard</h1>
          <p className="mt-2 text-sm text-slate-500">Upcoming visits, history, and reminder status.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={runReminders} className="btn-secondary btn-sm">
            Send due reminders
          </button>
          <Link to="/book" className="btn-primary btn-sm">
            New appointment
          </Link>
        </div>
      </div>
      {error ? <p className="alert-error">{error}</p> : null}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Upcoming", groups.upcoming.length],
          ["Completed", groups.completed.length],
          ["Cancelled", groups.cancelled.length],
        ].map(([label, count]) => (
          <article key={label} className="stat-card">
            <p className="stat-label">{label}</p>
            <p className="stat-value">{count}</p>
          </article>
        ))}
      </section>
      <AppointmentGroup title="Upcoming" items={groups.upcoming} />
      <AppointmentGroup title="Completed" items={groups.completed} />
      <AppointmentGroup title="Cancelled" items={groups.cancelled} />
      <section className="panel p-5 sm:p-6">
        <h2 className="text-2xl text-hospital-dark">Reminder pipeline</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2">Type</th>
                <th>Scheduled</th>
                <th>Sent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reminders.map((reminder) => (
                <tr key={reminder.id} className="border-t border-slate-100">
                  <td className="py-2">{reminder.type}</td>
                  <td>{new Date(reminder.scheduledAt).toLocaleString()}</td>
                  <td>{reminder.sentAt ? new Date(reminder.sentAt).toLocaleString() : "—"}</td>
                  <td>
                    <StatusBadge value={reminder.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
