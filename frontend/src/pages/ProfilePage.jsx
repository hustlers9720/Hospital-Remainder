import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((data) => setForm(data.user))
      .catch((err) => setError(err.message));
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!form.name || form.name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (!form.phone || form.phone.trim().length < 8) {
      toast.error("Phone must be at least 8 characters.");
      return;
    }
    setSaving(true);
    try {
      const data = await api.patch("/auth/me", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address || "",
        gender: form.gender || "unspecified",
        dateOfBirth: form.dateOfBirth || "",
        notificationPrefs: form.notificationPrefs,
      });
      setForm(data.user);
      setUser(data.user);
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!form) return <div className="px-4 py-10">{error || "Loading profile…"}</div>;

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-4 px-4 py-8">
      <div>
        <h1 className="text-3xl font-semibold text-hospital-dark">Profile</h1>
        <p className="text-sm text-slate-500">Reminders are emailed to {form.email}.</p>
      </div>
      <label className="block text-sm font-medium">
        Full name
        <input value={form.name} onChange={(event) => update("name", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
      </label>
      <label className="block text-sm font-medium">
        Phone
        <input value={form.phone} onChange={(event) => update("phone", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
      </label>
      <label className="block text-sm font-medium">
        Address
        <input value={form.address || ""} onChange={(event) => update("address", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Gender
          <select value={form.gender || "unspecified"} onChange={(event) => update("gender", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="unspecified">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          Date of birth
          <input type="date" value={form.dateOfBirth || ""} onChange={(event) => update("dateOfBirth", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
        </label>
      </div>
      <fieldset className="space-y-2 rounded-2xl bg-white p-4 text-sm ring-1 ring-sky-100">
        <legend className="px-1 font-medium">Reminder channels</legend>
        {[
          ["email", "Email"],
          ["inApp", "In-app notification"],
          ["sms", "SMS (only if Twilio is configured)"],
        ].map(([key, label]) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.notificationPrefs?.[key] !== false}
              onChange={(event) =>
                update("notificationPrefs", { ...form.notificationPrefs, [key]: event.target.checked })
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <button disabled={saving} className="rounded-lg bg-hospital px-4 py-2 font-medium text-white disabled:opacity-60">
        {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
