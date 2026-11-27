import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="state-note">Loading…</div>;
  if (!user) {
    const staff = roles?.includes("doctor") || (roles?.includes("admin") && !roles?.includes("patient"));
    const login = staff ? "/doctor/login" : "/login";
    return <Navigate to={`${login}?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    const home = user.role === "doctor" ? "/doctor" : user.role === "admin" ? "/admin" : "/dashboard";
    return <Navigate to={home} replace />;
  }
  return children;
}
