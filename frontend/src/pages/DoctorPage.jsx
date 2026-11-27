import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { StatusBadge } from "../components/common/StatusBadge";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const emptyWindow = () => ({ dayOfWeek: 1, start: "09:00", end: "17:00" });

export default function DoctorPage() {
  const [appointments, setAppointments] = useState([]);
  const [profile, setProfile] = useState(null);
  const [windows, setWindows] = useState([emptyWindow()]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [appointmentData, profileData] = await Promise.all([
      api.get("/appointments"),
      api.get("/doctor/profile"),
    ]);
    setAppointments(appointmentData.appointments);
    setProfile(profileData.doctor);
    setWindows(profileData.doctor.availability?.length ? profileData.doctor.availability : [emptyWindow()]);
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    const upcoming = appointments.filter(
      (item) => ["scheduled", "confirmed"].includes(item.status) && new Date(item.startsAt).getTime() >= Date.now() - 3600000,
    );
    const history = appointments.filter((item) => !upcoming.includes(item));
    return { upcoming, history };
  }, [appointments]);

  function updateProfile(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function updateWindow(index, field, value) {
    setWindows((current) => current.map((window, i) => (i === index ? { ...window, [field]: value } : window)));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const data = await api.patch("/doctor/profile", {
        specialization: profile.specialization,
        department: profile.department,
        bio: profile.bio,
        room: profile.room,
        slotMinutes: Number(profile.slotMinutes),
        availability: windows.map((window) => ({
          dayOfWeek: Number(window.dayOfWeek),
          start: window.start,
          end: window.end,
        })),
      });
      setProfile(data.doctor);
      setWindows(data.doctor.availability?.length ? data.doctor.availability : [emptyWindow()]);
      toast.success("Availability saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="state-note">Loading doctor desk…</div>;
  if (!profile) return <div className="alert-error mx-auto mt-10 max-w-3xl">{error || "Doctor profile not found."}</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-semibold text-hospital-dark">Doctor desk</h1>
        <p className="text-sm text-slate-500">
          {profile.name} · {profile.specialization}
        </p>
      </div>
      {error ? <p className="rounded-lg bg-rose-50 p-3 text-rose-700">{error}</p> : null}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl bg-white p-5 ring-1 ring-sky-100">
          <p className="text-sm text-slate-500">Upcoming visits</p>
          <p className="mt-1 text-3xl font-semibold text-hospital-dark">{groups.upcoming.length}</p>
        </article>
        <article className="rounded-2xl bg-white p-5 ring-1 ring-sky-100">
          <p className="text-sm text-slate-500">Earlier visits</p>
          <p className="mt-1 text-3xl font-semibold text-hospital-dark">{groups.history.length}</p>
        </article>
      </section>

      <AppointmentTable title="Assigned appointments" items={groups.upcoming} empty="No upcoming appointments." />
      <AppointmentTable title="Appointment history" items={groups.history} empty="No earlier appointments." />

      <form onSubmit={saveProfile} className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <div>
          <h2 className="text-lg font-semibold text-hospital-dark">Availability</h2>
          <p className="text-sm text-slate-500">Patients can only book open slots inside these hours. Lunch from 13:00 to 14:00 is held back.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">
            Specialization
            <input value={profile.specialization} onChange={(event) => updateProfile("specialization", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Department
            <input value={profile.department} onChange={(event) => updateProfile("department", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Room
            <input value={profile.room} onChange={(event) => updateProfile("room", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Slot length (minutes)
            <input
              type="number"
              min={10}
              max={120}
              value={profile.slotMinutes}
              onChange={(event) => updateProfile("slotMinutes", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Bio
          <textarea value={profile.bio} onChange={(event) => updateProfile("bio", event.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
        </label>
        <div className="space-y-2">
          {windows.map((window, index) => (
            <div key={`${window.dayOfWeek}-${index}`} className="flex flex-wrap items-end gap-2">
              <label className="text-sm font-medium">
                Day
                <select
                  value={window.dayOfWeek}
                  onChange={(event) => updateWindow(index, "dayOfWeek", event.target.value)}
                  className="mt-1 block rounded-lg border border-slate-200 px-3 py-2"
                >
                  {DAYS.map((day, dayIndex) => (
                    <option key={day} value={dayIndex}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Start
                <input type="time" value={window.start} onChange={(event) => updateWindow(index, "start", event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <label className="text-sm font-medium">
                End
                <input type="time" value={window.end} onChange={(event) => updateWindow(index, "end", event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <button
                type="button"
                onClick={() => setWindows((current) => current.filter((_, i) => i !== index))}
                className="rounded-lg border border-rose-200 px-3 py-2 text-sm text-rose-700"
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setWindows((current) => [...current, emptyWindow()])} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            Add hours
          </button>
        </div>
        <button disabled={saving} className="rounded-lg bg-hospital px-4 py-2 font-medium text-white disabled:opacity-60">
          {saving ? "Saving…" : "Save availability"}
        </button>
      </form>
    </div>
  );
}

function AppointmentTable({ title, items, empty }) {
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-sky-100">
      <h2 className="text-lg font-semibold text-hospital-dark">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{item.patient?.name || "Patient"}</p>
                <p className="text-sm text-slate-500">
                  {item.displayWhen}
                  {item.reason ? ` · ${item.reason}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge value={item.status} />
                <Link to={`/appointments/${item.id}`} className="text-sm font-medium text-hospital">
                  Details
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
