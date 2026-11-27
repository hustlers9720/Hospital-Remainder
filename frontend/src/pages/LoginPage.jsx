import { Link, Navigate } from "react-router-dom";
import { AuthForm } from "../components/common/AuthForm";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="state-note">Loading…</div>;
  if (user) {
    const home = user.role === "doctor" ? "/doctor" : user.role === "admin" ? "/admin" : "/dashboard";
    return <Navigate to={home} replace />;
  }
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
      <section>
        <p className="eyebrow">Patient portal</p>
        <h2 className="mt-3 text-4xl text-hospital-dark">Sign in to manage visits and reminders.</h2>
        <p className="mt-4 max-w-md text-slate-600">Booked appointments keep two email reminders: 1 hour before the visit, and again 30 minutes before.</p>
      </section>
      <div>
        <AuthForm mode="login" role="patient" />
        <p className="mx-auto mt-4 max-w-md text-center text-sm text-slate-500">
          New patient? <Link to="/register" className="text-link">Register</Link>
          {" · "}
          Staff? <Link to="/doctor/login" className="text-link">Doctor portal</Link>
        </p>
      </div>
    </div>
  );
}
