import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import { DoctorList } from "../components/doctors/DoctorList";

export default function BookPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(params.get("doctor") || "");
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoadingDoctors(true);
    api
      .get(`/doctors?q=${encodeURIComponent(q)}`)
      .then((data) => setDoctors(data.doctors))
      .catch((err) => setError(err.message))
      .finally(() => setLoadingDoctors(false));
  }, [q]);

  useEffect(() => {
    if (!doctorId) return;
    api.get(`/doctors/${doctorId}/slots`).then((data) => {
      setSlots(data.slots);
      if (data.slots[0]) {
        setDate(data.slots[0].date);
        setTime(data.slots[0].time);
      }
    });
  }, [doctorId]);

  const dates = useMemo(() => Array.from(new Set(slots.map((slot) => slot.date))), [slots]);
  const times = slots.filter((slot) => slot.date === date);
  const selected = doctors.find((doctor) => doctor.id === doctorId);

  async function book() {
    setError("");
    if (!doctorId || !date || !time) {
      setError("Choose a doctor, date, and time.");
      return;
    }
    if (reason.length > 300) {
      setError("Reason must be 300 characters or fewer.");
      return;
    }
    setSaving(true);
    try {
      const result = await api.post("/appointments", { doctorId, date, time, reason });
      const reminders = result.appointment.reminders || [];
      const pending = reminders.filter((item) => item.status === "PENDING").length;
      toast.success(`Appointment booked. ${pending} reminder email${pending === 1 ? "" : "s"} scheduled.`);
      navigate(`/appointments/${result.appointment.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not book";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <p className="eyebrow">Scheduling</p>
        <h1 className="page-title mt-3">Book an appointment</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">Choose a doctor, date, and time. The booking stores two reminder emails.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="panel h-fit p-4 sm:p-5">
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search doctors"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          {loadingDoctors ? <p className="mt-3 text-sm text-slate-500">Loading doctors…</p> : null}
          <DoctorList doctors={doctors} doctorId={doctorId} onSelect={setDoctorId} />
        </aside>
        <section className="panel p-5 sm:p-7">
          {selected ? (
            <>
              <h2 className="text-3xl text-hospital-dark">{selected.name}</h2>
              <p className="text-sm text-slate-500">
                {selected.specialization} · {selected.room}
              </p>
              <p className="mt-2 text-sm">{selected.bio}</p>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">
                  Date
                  <select value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    {dates.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Time slot</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {times.map((slot) => (
                      <button
                        type="button"
                        key={slot.time}
                        onClick={() => setTime(slot.time)}
                        className={`slot-btn ${time === slot.time ? "is-selected" : ""}`}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <label className="mt-4 block text-sm font-semibold text-slate-700">
                Reason for visit
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" rows={3} />
              </label>
              {error ? <p className="alert-error mt-3">{error}</p> : null}
              <button type="button" onClick={book} disabled={!date || !time || saving} className="btn-primary mt-4 disabled:opacity-50">
                {saving ? "Booking…" : "Confirm booking"}
              </button>
            </>
          ) : (
            <p className="text-slate-500">Select a doctor to see available dates and times.</p>
          )}
        </section>
      </div>
    </div>
  );
}
