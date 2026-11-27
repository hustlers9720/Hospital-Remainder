import { Link, Navigate } from "react-router-dom";
import { AuthForm } from "../components/common/AuthForm";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="state-note">Loading…</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
      <section>
        <p className="eyebrow">Create account</p>
        <h2 className="mt-3 text-4xl text-hospital-dark">Register once. Book with reminders included.</h2>
        <p className="mt-4 max-w-md text-slate-600">Your email is where CareLink sends the reminder for each booked visit.</p>
      </section>
      <div>
        <AuthForm mode="register" role="patient" />
        <p className="mx-auto mt-4 max-w-md text-center text-sm text-slate-500">
          Already registered? <Link to="/login" className="text-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
