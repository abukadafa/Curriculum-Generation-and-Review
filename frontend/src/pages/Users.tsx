import { useEffect, useState } from "react";
import { api } from "../api";

interface UserItem {
  id: string;
  email: string;
  full_name: string;
  role: string;
  institution?: string;
}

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

export default function Users() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  
  // Enrollment form state
  const [form, setForm] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "curriculum_developer",
    institution: "",
  });
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  const fetchUsers = () => {
    setLoading(true);
    api
      .listUsers()
      .then(setUsers)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollError(null);
    setEnrolling(true);
    try {
      await api.register(form);
      setForm({
        email: "",
        full_name: "",
        password: "",
        role: "curriculum_developer",
        institution: "",
      });
      setModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      setEnrollError(err.message || "Failed to enroll user");
    } finally {
      setEnrolling(false);
    }
  };

  const getRoleBadgeClass = (role: string) => {
    if (role.includes("admin")) {
      return "bg-purple-50 text-purple-700 border-purple-200";
    }
    if (role.includes("reviewer") || role.includes("examiner")) {
      return "bg-blue-50 text-blue-700 border-blue-200";
    }
    if (role.includes("developer") || role.includes("planner")) {
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
    return "bg-slate-50 text-slate-700 border-slate-200";
  };

  return (
    <div className="relative">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">User Management</h1>
          <p className="text-sm text-ink-light/80">
            View all registered platform members and enroll new faculty, planners, or reviewers.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-light transition-colors"
        >
          + Enroll user
        </button>
      </div>

      {loading && <p className="text-sm text-ink-light/72">Loading users…</p>}
      {error && <p className="text-sm text-caution">{error}</p>}

      {!loading && !error && (
        <div className="overflow-x-auto rounded-sm border border-line bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-slate-50 font-mono text-[10px] uppercase tracking-wider text-ink-light/72">
                <th className="px-6 py-3 font-medium">Full Name</th>
                <th className="px-6 py-3 font-medium">Email</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Institution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm text-ink">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{u.full_name}</td>
                  <td className="px-6 py-4 text-ink-light/90">{u.email}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getRoleBadgeClass(
                        u.role
                      )}`}
                    >
                      {u.role.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-ink-light/90">{u.institution || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Enroll Modal Overlay */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-sm border border-line bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Enroll New User</h2>
              <button
                onClick={() => {
                  setModalOpen(false);
                  setEnrollError(null);
                }}
                className="text-ink-light/72 hover:text-ink text-xl font-light"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleEnroll} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
                  Full Name
                </label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
                  placeholder="e.g. Professor Sarah Jane"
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
                  placeholder="name@university.edu"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-sm border border-line px-3 py-2 text-sm bg-white focus:border-ink"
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
                    placeholder="e.g. MIT"
                  />
                </div>
              </div>

              {enrollError && <p className="text-xs text-caution">{enrollError}</p>}

              <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setEnrollError(null);
                  }}
                  className="rounded-sm border border-line px-4 py-2 text-sm text-ink-light hover:border-ink hover:text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enrolling}
                  className="rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-light disabled:opacity-50 transition-colors"
                >
                  {enrolling ? "Enrolling…" : "Enroll Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
