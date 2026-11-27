import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

export function AuthForm({ mode, role }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, register } = useAuth();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const email = String(formData.get("email") || "").trim();
      const password = String(formData.get("password") || "");
      if (!email.includes("@")) throw new Error("Enter a valid email address.");
      if (mode === "register") {
        const name = String(formData.get("name") || "").trim();
        const phone = String(formData.get("phone") || "").trim();
        if (name.length < 2) throw new Error("Name must be at least 2 characters.");
        if (phone.length < 8) throw new Error("Phone must be at least 8 characters.");
        if (password.length < 8) throw new Error("Password must be at least 8 characters.");
        await register({ name, email, phone, password });
        toast.success("Account created.");
        navigate("/dashboard");
        return;
      }
      if (!password) throw new Error("Password is required.");
      const user = await login({ email, password, role });
      toast.success("Signed in.");
      const next = params.get("next");
      const fallback = user.role === "doctor" ? "/doctor" : user.role === "admin" ? "/admin" : "/dashboard";
      navigate(next || fallback);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to continue";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mx-auto w-full max-w-md space-y-4 p-6 sm:p-8">
      <div>
        <p className="eyebrow">{mode === "register" ? "New patient" : role === "doctor" ? "Staff" : "Patients"}</p>
        <h1 className="mt-3 text-3xl text-hospital-dark">
          {mode === "register" ? "Create a patient account" : role === "doctor" ? "Doctor sign in" : "Patient sign in"}
        </h1>
        <p className="note-chip mt-3">
          Demo password for seeded accounts: <strong>CareLink@123</strong>
        </p>
      </div>
      {mode === "register" ? (
        <>
          <label className="block text-sm font-semibold text-slate-700">
            Full name
            <input name="name" required minLength={2} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Phone
            <input name="phone" required minLength={8} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
          </label>
        </>
      ) : null}
      <label className="block text-sm font-semibold text-slate-700">
        Email
        <input
          name="email"
          type="email"
          required
          defaultValue={
            role === "doctor" ? "meera.sharma@carelink.hospital" : role === "admin" ? "admin@carelink.hospital" : "patient@carelink.hospital"
          }
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
        />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Password
        <input name="password" type="password" required defaultValue="CareLink@123" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
      </label>
      {error ? <p className="alert-error">{error}</p> : null}
      <button disabled={pending} className="btn-primary w-full disabled:opacity-60">
        {pending ? "Please wait…" : mode === "register" ? "Register" : "Sign in"}
      </button>
    </form>
  );
}
