import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { HOSPITAL } from "../utils/hospital";

function initials(name) {
  return String(name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function HomePage() {
  const [q, setQ] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingDoctors(true);
      api
        .get(`/doctors?q=${encodeURIComponent(q)}`)
        .then((data) => setDoctors(data.doctors))
        .catch(() => setDoctors([]))
        .finally(() => setLoadingDoctors(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const departments = useMemo(() => {
    const map = new Map();
    doctors.forEach((doctor) => {
      const key = doctor.department || "General";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(doctor);
    });
    return Array.from(map.entries());
  }, [doctors]);

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-teal-200/50 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="rise">
            <p className="eyebrow">Bengaluru · {HOSPITAL.name}</p>
            <h1 className="mt-5 max-w-xl text-4xl leading-[1.08] font-semibold text-[#0b1f3a] sm:text-5xl lg:text-[3.4rem]">
              Book a doctor visit. Get reminded before you miss it.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Every booked appointment stores two email reminders — 1 hour and 30 minutes before your slot — and a background job sends them even if this page is closed.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/book" className="btn-primary">
                Book appointment
              </Link>
              <Link to="/register" className="btn-secondary">
                Create patient account
              </Link>
            </div>
            <label className="mt-8 block max-w-xl">
              <span className="text-sm font-bold text-[#0b1f3a]">Find a doctor</span>
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search by name, specialty, or department"
                className="mt-2"
              />
            </label>
          </div>
          <div className="rise-2 relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="relative overflow-hidden rounded-[2rem] shadow-[0_30px_80px_-36px_rgba(7,24,44,0.75)] ring-1 ring-white/60">
              <img
                src="/hero-physician.jpg"
                alt="Physician in a white coat"
                className="h-[460px] w-full object-cover object-[center_18%] sm:h-[520px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071525]/75 via-[#071525]/5 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 grid gap-2 sm:inset-x-4 sm:bottom-4 sm:grid-cols-2">
                <article className="float-a rounded-2xl border border-white/30 bg-white/92 p-3.5 shadow-lg backdrop-blur">
                  <p className="text-[0.68rem] font-extrabold tracking-[0.14em] text-teal-700 uppercase">Reminder</p>
                  <p className="mt-1 font-display text-lg leading-tight text-[#0b1f3a]">1 hour before</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">A reminder email so you can leave for the hospital on time.</p>
                </article>
                <article className="float-b rounded-2xl border border-white/20 bg-[#0b1f3a]/88 p-3.5 text-white shadow-lg backdrop-blur">
                  <p className="text-[0.68rem] font-extrabold tracking-[0.14em] text-teal-200 uppercase">Final note</p>
                  <p className="mt-1 font-display text-lg leading-tight">30 minutes before</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">A final reminder with the doctor, date, and time.</p>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="doctors" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Care team</p>
            <h2 className="mt-3 text-3xl text-[#0b1f3a] sm:text-4xl">Find doctors</h2>
          </div>
          <p className="text-sm font-semibold text-slate-500">
            {loadingDoctors ? "Looking up doctors…" : `${doctors.length} available`}
          </p>
        </div>
        {doctors.length === 0 && !loadingDoctors ? (
          <p className="panel mt-6 p-6 text-sm text-slate-500">No doctors match that search. Try a name, specialty, or department.</p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {doctors.map((doctor) => (
              <li key={doctor.id} className="panel lift flex h-full flex-col p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#0f766e] font-bold text-white">
                    {initials(doctor.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0b1f3a]">{doctor.name}</p>
                    <p className="truncate text-sm text-slate-500">{doctor.specialization}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm font-semibold text-teal-800">{doctor.department}</p>
                {doctor.bio ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{doctor.bio}</p> : null}
                <Link to={`/book?doctor=${doctor.id}`} className="btn-primary btn-sm mt-4 w-fit">
                  Book
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="about" className="mx-auto grid max-w-7xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <p className="eyebrow">About</p>
          <h2 className="mt-3 max-w-xl text-3xl text-[#0b1f3a] sm:text-4xl">A calmer way to keep a hospital appointment.</h2>
          <p className="mt-4 max-w-2xl text-slate-600">
            {HOSPITAL.name} is built around the visit itself. You choose a doctor and a time, and the appointment keeps the two reminder emails that are sent before you need to leave.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["1 hour", "Time to leave for the hospital."],
              ["30 min", "Doctor, date, and time, once more."],
              ["Background", "Reminders send with the page closed."],
            ].map(([title, copy]) => (
              <article key={title} className="rounded-2xl bg-white/80 p-4 ring-1 ring-slate-200/80">
                <p className="font-display text-xl text-[#0f766e]">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </div>
        <aside className="panel relative overflow-hidden p-6 sm:p-8">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-teal-100" />
          <p className="relative text-sm font-extrabold tracking-[0.14em] text-teal-700 uppercase">Hospital</p>
          <p className="relative mt-3 font-display text-3xl text-[#0b1f3a]">{HOSPITAL.name}</p>
          <p className="relative mt-3 text-slate-600">{HOSPITAL.location}</p>
          <p className="relative mt-4 text-sm text-slate-500">Timezone {HOSPITAL.timezone}</p>
        </aside>
      </section>

      <section id="services" className="bg-white/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow">Services</p>
          <h2 className="mt-3 text-3xl text-[#0b1f3a] sm:text-4xl">Departments you can book</h2>
          <p className="mt-3 max-w-2xl text-slate-600">These departments come from the doctors currently available. Search above to narrow the list.</p>
          {departments.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">{loadingDoctors ? "Loading departments…" : "No departments match this search."}</p>
          ) : (
            <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {departments.map(([name, list]) => (
                <li key={name} className="panel lift p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-700">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path strokeLinecap="round" d="M4 19V8l8-4 8 4v11" />
                      <path strokeLinecap="round" d="M9 19v-6h6v6" />
                    </svg>
                  </span>
                  <h3 className="mt-4 text-2xl text-[#0b1f3a]">{name}</h3>
                  <p className="mt-1 text-sm font-semibold text-teal-800">
                    {list.length} doctor{list.length === 1 ? "" : "s"}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{[...new Set(list.map((doctor) => doctor.specialization))].join(" · ")}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="eyebrow">Why CareLink</p>
        <h2 className="mt-3 max-w-xl text-3xl text-[#0b1f3a] sm:text-4xl">Why patients use the reminder desk</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ["Two reminders, every booking", "A visit stores an email 1 hour before and another 30 minutes before."],
            ["They still send if you leave", "A background job delivers due reminders even when this website is closed."],
            ["Find the right doctor", "Search by name, specialty, or department, then book an open slot."],
          ].map(([title, copy], index) => (
            <article key={title} className="panel lift p-6">
              <span className="font-display text-3xl text-teal-700/80">0{index + 1}</span>
              <h3 className="mt-3 text-2xl text-[#0b1f3a]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="bg-[#0b1f3a] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold tracking-[0.14em] text-teal-100 uppercase">How it works</p>
          <h2 className="mt-3 max-w-xl text-3xl sm:text-4xl">From account to reminder</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ["Create a patient account", "Register with your name, phone, and email. Reminders are sent to that inbox."],
              ["Choose a doctor and a slot", "Search the care team, pick a date, and confirm an open time."],
              ["Keep both reminder emails", "The booking stores the 1-hour and 30-minute reminders for that visit."],
            ].map(([title, copy], index) => (
              <li key={title} className="rounded-[1.4rem] border border-white/10 bg-white/5 p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-teal-400/15 font-bold text-teal-100">{index + 1}</span>
                <h3 className="mt-4 text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{copy}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="reminders" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="eyebrow">Appointment reminders</p>
        <h2 className="mt-3 text-3xl text-[#0b1f3a] sm:text-4xl">Two emails. One visit.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[
            ["1 hour before", "A reminder email so you can leave for the hospital on time.", "Leave with time to spare"],
            ["30 minutes before", "A final reminder with the doctor, date, and time.", "The last check before you arrive"],
          ].map(([title, copy, note]) => (
            <article key={title} className="panel lift p-6 sm:p-8">
              <p className="text-sm font-bold tracking-wide text-teal-700 uppercase">{note}</p>
              <h3 className="mt-2 text-3xl text-[#0b1f3a]">{title}</h3>
              <p className="mt-3 max-w-md text-slate-600">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0b1f3a] via-[#12324f] to-[#0f766e] px-6 py-10 text-white shadow-[0_30px_70px_-40px_rgba(7,24,44,0.9)] sm:px-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl">Ready for the next visit?</h2>
            <p className="mt-3 text-slate-200">Book an open slot. CareLink stores both reminder emails with the appointment.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/book" className="btn-primary btn-on-dark">
              Book appointment
            </Link>
            <Link to="/register" className="btn-primary btn-outline-light">
              Create patient account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
