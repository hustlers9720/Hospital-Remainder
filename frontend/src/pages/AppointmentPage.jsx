import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function AppointmentPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api.get(`/appointments/${id}`);
    setItem(data.appointment);
    setNotes(data.appointment.notes || "");
    if (data.appointment.doctor) {
      const slotData = await api.get(`/doctors/${data.appointment.doctor.id}/slots`);
      setSlots(slotData.slots);
    }
    if ((user?.role === "doctor" || user?.role === "admin") && data.appointment.patient?.id) {
      const hist = await api.get(`/appointments?patientId=${encodeURIComponent(data.appointment.patient.id)}`);
      setHistory(hist.appointments.filter((entry) => entry.id !== data.appointment.id));
    }
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [id, user?.role]);

  async function act(action, extra = {}) {
    setError("");
    setMessage("");
    try {
      const data = await api.patch(`/appointments/${id}`, { action, ...extra });
      setItem(data.appointment);
      setNotes(data.appointment.notes || "");
      setMessage("Updated successfully.");
      toast.success("Appointment updated.");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Update failed";
      setError(text);
      toast.error(text);
    }
  }

  if (!item) return <div className={error ? "alert-error mx-auto mt-10 max-w-4xl" : "state-note"}>{error || "Loading appointment…"}</div>;

  const staff = user?.role === "doctor" || user?.role === "admin";
  const back = user?.role === "doctor" ? "/doctor" : user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <Link to={back} className="text-link text-sm">
        ← Back to dashboard
      </Link>
      <section className="panel p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[2rem]">Appointment details</h1>
            <p className="text-slate-500">{item.displayWhen}</p>
          </div>
          <StatusBadge value={item.status} />
        </div>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Doctor</dt>
            <dd className="font-medium">{item.doctor?.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Specialization</dt>
            <dd className="font-medium">{item.doctor?.specialization}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Date</dt>
            <dd className="font-medium">{item.date}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Time</dt>
            <dd className="font-medium">{item.time}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Hospital location</dt>
            <dd className="font-medium">{item.location}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Patient</dt>
            <dd className="font-medium">{item.patient?.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Contact</dt>
            <dd className="font-medium">
              {item.patient?.phone}
              <br />
              {item.patient?.email}
            </dd>
          </div>
          {item.reason ? (
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Reason</dt>
              <dd className="font-medium">{item.reason}</dd>
            </div>
          ) : null}
        </dl>
        {error ? <p className="alert-error mt-4">{error}</p> : null}
        {message ? <p className="alert-success mt-4">{message}</p> : null}
        <div className="mt-5 flex flex-wrap gap-2">
          {user?.role === "patient" ? (
            <>
              <button type="button" onClick={() => act("confirm-attendance")} className="btn-primary btn-sm">
                Confirm attendance
              </button>
              <button type="button" onClick={() => act("cancel", { reason: "Cancelled by patient" })} className="btn-danger">
                Cancel
              </button>
            </>
          ) : null}
          {staff ? (
            <>
              <button type="button" onClick={() => act("accept")} className="btn-primary btn-sm">
                Accept
              </button>
              <button type="button" onClick={() => act("reject", { reason: "Declined by doctor" })} className="btn-danger">
                Reject
              </button>
              <button type="button" onClick={() => act("complete")} className="btn-secondary btn-sm">
                Complete
              </button>
              <button type="button" onClick={() => act("cancel", { reason: "Cancelled by doctor" })} className="btn-danger">
                Cancel
              </button>
              <select
                className="!w-auto text-sm"
                defaultValue=""
                onChange={(event) => {
                  if (event.target.value) act("set-status", { status: event.target.value });
                }}
              >
                <option value="">Set status</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </>
          ) : null}
        </div>
      </section>
      <section className="panel p-6 sm:p-7">
        <h2 className="text-2xl text-hospital-dark">Reschedule</h2>
        <p className="mt-1 text-sm text-slate-500">Pending reminders are replaced with a new 1-hour and 30-minute pair for the updated time.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <select value={date} onChange={(event) => setDate(event.target.value)} className="!w-auto text-sm">
            <option value="">Date</option>
            {Array.from(new Set(slots.map((slot) => slot.date))).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select value={time} onChange={(event) => setTime(event.target.value)} className="!w-auto text-sm">
            <option value="">Time</option>
            {slots
              .filter((slot) => slot.date === date)
              .map((slot) => (
                <option key={slot.time}>{slot.time}</option>
              ))}
          </select>
          <button type="button" onClick={() => act("reschedule", { date, time })} className="btn-primary btn-sm">
            Save new time
          </button>
        </div>
      </section>
      {staff ? (
        <section className="panel p-6 sm:p-7">
          <h2 className="text-2xl text-hospital-dark">Clinical notes</h2>
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-3 w-full rounded-lg border px-3 py-2 text-sm" rows={3} />
          <button type="button" onClick={() => act("notes", { notes })} className="btn-primary btn-sm mt-3">
            Save notes
          </button>
        </section>
      ) : null}
      {staff && history.length > 0 ? (
        <section className="panel p-6 sm:p-7">
          <h2 className="text-2xl text-hospital-dark">Patient appointment history</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {entry.displayWhen} · {entry.doctor?.name}
                </span>
                <StatusBadge value={entry.status} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="panel p-6 sm:p-7">
        <h2 className="text-2xl text-hospital-dark">Reminders</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(item.reminders || []).length === 0 ? (
            <li className="text-slate-500">Two reminders are created when the appointment is booked.</li>
          ) : (
            item.reminders.map((reminder) => (
              <li key={reminder.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-3">
                <span>
                  {reminder.type} · {new Date(reminder.scheduledAt).toLocaleString()}
                </span>
                <StatusBadge value={reminder.status} />
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
