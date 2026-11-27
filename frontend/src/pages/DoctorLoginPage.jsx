import { Link, Navigate } from "react-router-dom";
import { AuthForm } from "../components/common/AuthForm";
import { useAuth } from "../context/AuthContext";

export default function DoctorLoginPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="state-note">Loading…</div>;
  if (user) {
    const home = user.role === "doctor" ? "/doctor" : user.role === "admin" ? "/admin" : "/dashboard";
    return <Navigate to={home} replace />;
  }
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
      <section>
        <p className="eyebrow">Doctor desk</p>
        <h2 className="mt-3 text-4xl text-hospital-dark">Sign in to your appointments and hours.</h2>
        <p className="mt-4 max-w-md text-slate-600">Doctors review assigned visits, update availability, and open each appointment from the desk.</p>
      </section>
      <div>
        <AuthForm mode="login" role="doctor" />
        <p className="mx-auto mt-4 max-w-md text-center text-sm text-slate-500">
          Administrators can also sign in here with <strong>admin@carelink.hospital</strong>.{" "}
          <Link to="/login" className="text-link">Patient login</Link>
        </p>
      </div>
    </div>
  );
}
