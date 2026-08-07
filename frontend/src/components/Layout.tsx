import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/", label: "Curricula" },
  { to: "/generate", label: "Generate" },
  { to: "/review", label: "Review" },
  { to: "/standards", label: "Standards" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user && (user.role === "super_administrator" || user.role === "institution_administrator");
  const visibleNavItems = [
    ...navItems,
    ...(isAdmin ? [{ to: "/users", label: "Users" }] : []),
  ];

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b-2 border-gold bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
              Curriculum AI
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest text-gold-dark/80">
              research platform
            </span>
          </div>
          <nav className="flex items-center gap-6">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `font-body text-sm transition-colors ${
                    isActive ? "text-ink font-medium" : "text-ink-light/72 hover:text-ink"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user ? (
              <div className="flex items-center gap-3 border-l border-line pl-6">
                <div className="text-right leading-tight">
                  <div className="text-xs font-medium text-ink">{user.full_name}</div>
                  <div className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                    {user.role.replace(/_/g, " ")}
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                  className="rounded-sm border border-line px-3 py-1.5 text-xs text-ink-light hover:border-ink hover:text-ink"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className="rounded-sm bg-ink px-3 py-1.5 text-xs text-paper hover:bg-ink-light"
              >
                Sign in
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
