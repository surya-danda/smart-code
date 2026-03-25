import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/editor', label: '⚡ Editor' },
  { to: '/repo-scanner', label: '🔍 Repo Scanner' },
  { to: '/dashboard', label: '📊 Dashboard' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-vsc-border px-6 py-3 flex items-center justify-between">
      {/* Logo */}
      <NavLink to="/editor" className="flex items-center gap-2 group">
        <div className="w-8 h-8 rounded-lg bg-vsc-accent flex items-center justify-center text-white font-bold text-sm group-hover:shadow-lg group-hover:shadow-blue-500/30 transition-all">
          ⚡
        </div>
        <span className="font-bold text-base gradient-text">SmartCode</span>
        <span className="hidden sm:block text-xs text-vsc-muted font-mono border border-vsc-border rounded px-1.5 py-0.5">AI Review</span>
      </NavLink>

      {/* Nav Links */}
      <div className="hidden md:flex items-center gap-1">
        {navItems.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-vsc-accent text-white'
                  : 'text-vsc-muted hover:text-vsc-text hover:bg-vsc-panel'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>

      {/* User */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-xs text-vsc-text font-medium truncate max-w-[160px]">{user?.email}</span>
          <span className="text-[10px] text-vsc-muted">Authenticated</span>
        </div>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-vsc-accent to-vsc-accent2 flex items-center justify-center text-white text-xs font-bold">
          {user?.email?.[0]?.toUpperCase() || 'U'}
        </div>
        <button
          onClick={handleLogout}
          className="btn-secondary text-xs px-3 py-1.5"
          title="Sign out"
        >
          Sign Out
        </button>
      </div>
    </nav>
  );
}
