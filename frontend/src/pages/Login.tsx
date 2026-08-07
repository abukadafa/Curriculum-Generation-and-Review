import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Sign in</h1>
      <p className="mb-6 text-sm text-ink-light/80">Access the curriculum platform.</p>
      <form onSubmit={onSubmit} className="space-y-4 rounded-sm border border-line bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        {error && <p className="text-xs text-caution">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm bg-ink py-2 text-sm text-paper hover:bg-ink-light disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-ink-light/72">
        No account?{" "}
        <Link to="/register" className="text-verified underline">
          Register
        </Link>
      </p>
    </div>
  );
}
