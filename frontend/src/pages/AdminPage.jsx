import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { StatusBadge } from "../components/common/StatusBadge";

const emptyStaff = {
  name: "",
  email: "",
  phone: "",
  password: "CareLink@123",
  role: "doctor",
  specialization: "General Practice",
  department: "General Medicine",
  room: "OPD",
};

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [departments, setDepartments] = useState("");
  const [staff, setStaff] = useState(emptyStaff);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    const overview = await api.get("/admin/overview");
    setData(overview);
    setSettings(overview.settings || {});
    setDepartments((overview.settings?.departments || []).join(", "));
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await api.patch("/admin/overview", {
        hospitalName: settings.hospitalName,
        location: settings.location,
        timeZone: settings.timeZone,
        phone: settings.phone,
        emailEnabled: Boolean(settings.emailEnabled),
        smsEnabled: Boolean(settings.smsEnabled),
        inAppEnabled: Boolean(settings.inAppEnabled),
        autoConfirmBookings: Boolean(settings.autoConfirmBookings),
        departments: departments
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setSettings(result.settings);
      toast.success("Hospital settings saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeUser(id, patch) {
    try {
      await api.patch("/admin/users", { id, ...patch });
      await load();
      toast.success("User updated.");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function createStaff(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post("/admin/users", staff);
      setStaff(emptyStaff);
      await load();
      toast.success("Staff account created.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function runReminders() {
    try {
      const result = await api.post("/reminders/run");
      toast.success(`Reminders checked. Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}.`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <div className="px-4 py-10">Loading admin desk…</div>;
  if (!data || !settings) return <div className="px-4 py-10 text-rose-700">{error || "Could not load admin data."}</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-hospital-dark">Hospital admin</h1>
          <p className="text-sm text-slate-500">Staff, bookings, and the reminder queue.</p>
        </div>
        <button type="button" onClick={runReminders} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">
          Send due reminders now
        </button>
      </div>
      {error ? <p className="rounded-lg bg-rose-50 p-3 text-rose-700">{error}</p> : null}

      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["Patients", data.counts.patients],
          ["Doctors", data.counts.doctors],
          ["Appointments", data.counts.appointments],
          ["Pending reminders", data.counts.pendingReminders],
        ].map(([label, count]) => (
          <article key={label} className="rounded-2xl bg-white p-5 ring-1 ring-sky-100">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-3xl font-semibold text-hospital-dark">{count}</p>
          </article>
        ))}
      </section>

      <form onSubmit={saveSettings} className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <h2 className="text-lg font-semibold text-hospital-dark">Hospital settings</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">
            Name
            <input value={settings.hospitalName || ""} onChange={(event) => setSettings({ ...settings, hospitalName: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Phone
            <input value={settings.phone || ""} onChange={(event) => setSettings({ ...settings, phone: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium md:col-span-2">
            Location
            <input value={settings.location || ""} onChange={(event) => setSettings({ ...settings, location: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Time zone
            <input value={settings.timeZone || ""} onChange={(event) => setSettings({ ...settings, timeZone: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Departments
            <input value={departments} onChange={(event) => setDepartments(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          {[
            ["emailEnabled", "Email reminders"],
            ["inAppEnabled", "In-app notices"],
            ["smsEnabled", "SMS when Twilio is set"],
            ["autoConfirmBookings", "Auto-confirm new bookings"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input type="checkbox" checked={Boolean(settings[key])} onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })} />
              {label}
            </label>
          ))}
        </div>
        <button disabled={saving} className="rounded-lg bg-hospital px-4 py-2 font-medium text-white disabled:opacity-60">
          {saving ? "Saving…" : "Save settings"}
        </button>
      </form>

      <form onSubmit={createStaff} className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <h2 className="text-lg font-semibold text-hospital-dark">Add staff</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ["name", "Name"],
            ["email", "Email"],
            ["phone", "Phone"],
            ["password", "Temporary password"],
            ["specialization", "Specialization"],
            ["department", "Department"],
            ["room", "Room"],
          ].map(([key, label]) => (
            <label key={key} className="text-sm font-medium">
              {label}
              <input
                required={["name", "email", "phone"].includes(key)}
                type={key === "email" ? "email" : "text"}
                value={staff[key]}
                onChange={(event) => setStaff({ ...staff, [key]: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </label>
          ))}
          <label className="text-sm font-medium">
            Role
            <select value={staff.role} onChange={(event) => setStaff({ ...staff, role: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        </div>
        <button disabled={saving} className="rounded-lg bg-hospital px-4 py-2 font-medium text-white disabled:opacity-60">
          Create account
        </button>
      </form>

      <section className="overflow-x-auto rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <h2 className="text-lg font-semibold text-hospital-dark">People</h2>
        <table className="mt-3 w-full min-w-[720px] text-left text-sm">
          <thead className="text-slate-500">
            <tr>
              <th className="py-2">Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="py-2">{user.name}</td>
                <td>{user.email}</td>
                <td>
                  <select value={user.role} onChange={(event) => changeUser(user.id, { role: event.target.value })} className="rounded-lg border border-slate-200 px-2 py-1">
                    <option value="patient">patient</option>
                    <option value="doctor">doctor</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td>
                  <button type="button" onClick={() => changeUser(user.id, { active: !user.active })} className="text-hospital">
                    {user.active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="overflow-x-auto rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <h2 className="text-lg font-semibold text-hospital-dark">Recent appointments</h2>
        <table className="mt-3 w-full min-w-[640px] text-left text-sm">
          <thead className="text-slate-500">
            <tr>
              <th className="py-2">When</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.appointments.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="py-2">
                  <Link to={`/appointments/${item.id}`} className="text-hospital">
                    {new Date(item.startsAt).toLocaleString()}
                  </Link>
                </td>
                <td>{item.patient}</td>
                <td>{item.doctor}</td>
                <td>
                  <StatusBadge value={item.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="overflow-x-auto rounded-2xl bg-white p-5 ring-1 ring-sky-100">
        <h2 className="text-lg font-semibold text-hospital-dark">Reminder queue</h2>
        <table className="mt-3 w-full min-w-[640px] text-left text-sm">
          <thead className="text-slate-500">
            <tr>
              <th className="py-2">Type</th>
              <th>Scheduled</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.reminders.map((reminder) => (
              <tr key={reminder.id} className="border-t border-slate-100">
                <td className="py-2">{reminder.type}</td>
                <td>{new Date(reminder.scheduledAt).toLocaleString()}</td>
                <td>
                  <StatusBadge value={reminder.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
