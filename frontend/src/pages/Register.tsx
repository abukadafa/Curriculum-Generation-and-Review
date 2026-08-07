import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

const ROLES = [
  "curriculum_developer",
  "academic_planner",
  "institution_administrator",
  "faculty_administrator",
  "department_administrator",
  "accreditation_officer",
  "quality_assurance_officer",
  "lecturer",
  "industry_reviewer",
  "external_examiner",
  "policy_maker",
  "researcher",
  "student",
  "guest_reviewer",
  "super_administrator",
];

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "curriculum_developer",
    institution: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.register(form);
      await login(form.email, form.password);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Register</h1>
      <p className="mb-6 text-sm text-ink-light/80">Create an account for your role.</p>
      <form onSubmit={onSubmit} className="space-y-4 rounded-sm border border-line bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Full name
          </label>
          <input
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Email
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Role
          </label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Institution (optional)
          </label>
          <input
            value={form.institution}
            onChange={(e) => setForm({ ...form, institution: e.target.value })}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        {error && (
          <div className={`rounded-sm p-3 text-xs border ${
            error.includes("Authentication required") || error.includes("Only administrators")
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-red-50 border-red-200 text-caution"
          }`}>
            {error.includes("Authentication required") || error.includes("Only administrators") ? (
              <div>
                <p className="font-semibold mb-0.5">Public Registration Closed</p>
                <p>An administrator is already configured. New users must be enrolled by an administrator.</p>
              </div>
            ) : (
              error
            )}
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm bg-ink py-2 text-sm text-paper hover:bg-ink-light disabled:opacity-50"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-ink-light/72">
        Already have an account?{" "}
        <Link to="/login" className="text-verified underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
