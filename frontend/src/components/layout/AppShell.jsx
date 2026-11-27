import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { HOSPITAL } from "../../utils/hospital";

const explore = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#services", label: "Services" },
  { href: "/#doctors", label: "Find Doctors" },
  { href: "/#contact", label: "Contact" },
];

function isActive(pathname, hash, href) {
  if (href === "/") return pathname === "/" && hash === "";
  if (href.includes("#")) {
    const target = href.slice(href.indexOf("#"));
    return pathname === "/" && hash === target;
  }
  return pathname === href;
}

function BrandMark({ light = false }) {
  return (
    <Link to="/" className="group flex min-w-0 items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#0f766e] text-white shadow-lg shadow-teal-950/20 transition duration-200 group-hover:scale-[1.04]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path fill="currentColor" d="M10.2 3.5h3.6v6.7h6.7v3.6h-6.7v6.7h-3.6v-6.7H3.5v-3.6h6.7z" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className={`block truncate font-display text-[1.2rem] leading-none ${light ? "text-white" : "text-[#0b1f3a]"}`}>CareLink</span>
        <span className={`mt-1 block text-[0.72rem] font-semibold tracking-[0.14em] uppercase ${light ? "text-teal-100/80" : "text-slate-500"}`}>
          General Hospital
        </span>
      </span>
    </Link>
  );
}

function SocialIcon({ children, label }) {
  return (
    <a
      href="#contact"
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-teal-100 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white"
    >
      {children}
    </a>
  );
}

export function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!location.hash) return undefined;
    const id = location.hash.slice(1);
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => clearTimeout(timer);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    api
      .get("/notifications")
      .then((data) => setUnread(data.unread || 0))
      .catch(() => setUnread(0));
  }, [user, location.pathname]);

  async function signOut() {
    await logout();
    navigate("/");
  }

  const home = user?.role === "doctor" ? "/doctor" : user?.role === "admin" ? "/admin" : "/dashboard";
  const links = [
    { href: "/", label: "Home", show: true },
    { href: "/book", label: "Book", show: user?.role === "patient" || user?.role === "admin" },
    { href: "/dashboard", label: "My visits", show: user?.role === "patient" },
    { href: "/doctor", label: "Doctor desk", show: user?.role === "doctor" },
    { href: "/admin", label: "Admin", show: user?.role === "admin" },
    { href: "/notifications", label: "Notifications", show: Boolean(user), badge: unread },
    { href: "/profile", label: "Profile", show: user?.role === "patient" },
  ];
  const accountLinks = links.filter((link) => link.show && link.href !== "/" && link.href !== "/book");
  const canBook = !user || user.role === "patient" || user.role === "admin";

  function itemClass(href) {
    return `nav-link ${isActive(location.pathname, location.hash, href) ? "is-active" : ""}`;
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 shadow-[0_10px_30px_-24px_rgba(7,24,44,0.8)] backdrop-blur-xl">
        <div className="mx-auto flex h-[4.6rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <BrandMark />
          <nav className="nav-desktop items-center gap-0.5" aria-label="Primary">
            {explore.map((link) => (
              <Link key={link.href} to={link.href} className={itemClass(link.href)} aria-current={isActive(location.pathname, location.hash, link.href) ? "page" : undefined}>
                {link.label}
              </Link>
            ))}
            {accountLinks.length ? <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" /> : null}
            {accountLinks.map((link) => (
              <Link key={link.href} to={link.href} className={itemClass(link.href)} aria-current={isActive(location.pathname, location.hash, link.href) ? "page" : undefined}>
                {link.label}
                {link.badge ? <span className="nav-badge">{link.badge}</span> : null}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to={user.role === "patient" ? "/profile" : home} className="hidden max-w-[9rem] truncate rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 sm:block">
                {user.name}
              </Link>
            ) : (
              <>
                <Link to="/doctor/login" className="btn-ghost hidden xl:inline-flex">
                  Doctor login
                </Link>
                <Link to="/login" className="btn-secondary btn-sm hidden sm:inline-flex">
                  Login
                </Link>
                <Link to="/register" className="btn-secondary btn-sm hidden md:inline-flex">
                  Register
                </Link>
              </>
            )}
            {user ? (
              <button type="button" onClick={signOut} className="btn-secondary btn-sm">
                Sign out
              </button>
            ) : null}
            {canBook ? (
              <Link to="/book" className="btn-primary btn-sm">
                <span className="sm:hidden">Book</span>
                <span className="hidden sm:inline">Book Appointment</span>
              </Link>
            ) : null}
            <button
              type="button"
              className="nav-toggle h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#0b1f3a]"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="flex w-5 flex-col gap-1.5">
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? "opacity-0" : ""}`} />
                <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav className="mobile-panel border-t border-slate-100 bg-white px-4 py-4 shadow-inner" aria-label="Mobile">
            <div className="mx-auto grid max-w-7xl gap-1">
              {explore.map((link) => (
                <Link key={link.href} to={link.href} className={itemClass(link.href)} onClick={() => setMenuOpen(false)}>
                  {link.label}
                </Link>
              ))}
              {accountLinks.map((link) => (
                <Link key={link.href} to={link.href} className={itemClass(link.href)} onClick={() => setMenuOpen(false)}>
                  {link.label}
                  {link.badge ? <span className="nav-badge">{link.badge}</span> : null}
                </Link>
              ))}
              {!user ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <Link to="/login" className="btn-secondary" onClick={() => setMenuOpen(false)}>
                    Login
                  </Link>
                  <Link to="/register" className="btn-secondary" onClick={() => setMenuOpen(false)}>
                    Register
                  </Link>
                  <Link to="/doctor/login" className="btn-secondary" onClick={() => setMenuOpen(false)}>
                    Doctor login
                  </Link>
                </div>
              ) : null}
            </div>
          </nav>
        ) : null}
      </header>
      <main className={location.pathname === "/" ? "flex-1" : "inner-main flex-1"}>{children}</main>
      <footer id="contact" className="relative bg-[#071525] text-slate-300">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/70 to-transparent" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="max-w-xs">
            <BrandMark light />
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              {HOSPITAL.name} helps patients book a visit and receive email reminders 1 hour and 30 minutes before each appointment.
            </p>
            <div className="mt-5 flex gap-2">
              <SocialIcon label="Contact CareLink">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z" />
                </svg>
              </SocialIcon>
              <SocialIcon label="CareLink updates">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 4.8A4.2 4.2 0 1 0 16.2 12 4.2 4.2 0 0 0 12 7.8zm5.4-.9a1 1 0 1 0 1 1 1 1 0 0 0-1-1z" />
                </svg>
              </SocialIcon>
              <SocialIcon label="CareLink messages">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M4 5h16a1 1 0 0 1 1 1v12.2L16.7 14H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
                </svg>
              </SocialIcon>
              <SocialIcon label="CareLink professional network">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M6.5 9H4V20h2.5zM5.2 4A1.6 1.6 0 1 0 5.2 7.2 1.6 1.6 0 0 0 5.2 4zM20 20h-2.5v-5.6c0-1.8-.8-2.4-1.8-2.4s-2 .9-2 2.5V20H11V9h2.4v1.5c.5-.8 1.6-1.7 3.3-1.7 2.3 0 3.3 1.4 3.3 4.1z" />
                </svg>
              </SocialIcon>
            </div>
          </div>
          <div>
            <h2 className="font-sans text-sm font-extrabold tracking-[0.14em] text-white uppercase">Explore</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {explore.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-slate-400 transition hover:text-teal-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-sans text-sm font-extrabold tracking-[0.14em] text-white uppercase">Patient resources</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                ["/book", "Book appointment"],
                ["/login", "Patient login"],
                ["/register", "Create an account"],
                ["/dashboard", "My visits"],
                ["/notifications", "Notifications"],
                ["/doctor/login", "Doctor portal"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link to={href} className="text-slate-400 transition hover:text-teal-200">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-sans text-sm font-extrabold tracking-[0.14em] text-white uppercase">Contact</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">{HOSPITAL.location}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">Email reminders are sent 1 hour and 30 minutes before each booked visit.</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© {new Date().getFullYear()} {HOSPITAL.name}. All rights reserved.</p>
            <p>{HOSPITAL.timezone.replace("_", " ")}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
