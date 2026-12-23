import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Refrigerator,
  Clock,
  Sparkles,
  BarChart3,
  ShoppingCart,
  Bell,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Leaf,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pantry', label: 'My Pantry', icon: Refrigerator },
  { to: '/expiry', label: 'Expiry Tracker', icon: Clock },
  { to: '/recipes', label: 'AI Recipe Assistant', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/shopping', label: 'Shopping List', icon: ShoppingCart },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout({ children }) {
  const { user, logout, unreadCount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const profileRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    navigate(`/pantry?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out safely.');
      navigate('/login');
    } catch {
      toast.error('Failed to log out.');
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-[#EBF0ED] px-4 dark:border-slate-800/80">
        <NavLink to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-700 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                FRIDGELOG
              </div>
              <div className="truncate text-[10px] font-medium uppercase tracking-wider text-forest-700 dark:text-forest-400">
                Expiry Intelligence
              </div>
            </div>
          )}
        </NavLink>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:inline-flex dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
          <NavLink
            key={to}
            to={to}
            title={collapsed && !isMobile ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-forest-50/80 hover:text-forest-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-500 group-hover:text-forest-700 dark:text-slate-400 dark:group-hover:text-forest-300'
                  }`}
                />
                {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
                {showBadge && unreadCount > 0 && (
                  <span
                    className={`ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-forest-100 text-forest-800 dark:bg-forest-900 dark:text-forest-200'
                    }`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom user card */}
      <div className="border-t border-[#EBF0ED] p-3 dark:border-slate-800/80">
        {(!collapsed || isMobile) ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-900/70">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user?.name}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user?.email}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-white">
              {initials}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7F6] dark:bg-[#0B120F]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E4E8E5] bg-white transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800/80 dark:bg-[#0F1713] ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#E4E8E5] bg-white dark:border-slate-800 dark:bg-[#0F1713]">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E4E8E5] bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800/80 dark:bg-[#0F1713]/85">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-[#DCE2DE] p-2 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search pantry items, notes, or barcodes..."
                className="w-full rounded-xl border border-[#E1E6E3] bg-[#F7F9F8] py-2 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-forest-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest-600/15 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-forest-400"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="relative rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-forest-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl border border-[#E1E6E3] bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-white">
                  {initials}
                </div>
                <span className="hidden max-w-[120px] truncate text-sm font-medium text-slate-800 sm:block dark:text-slate-200">
                  {user?.name}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E4E8E5] bg-white p-1.5 shadow-modal dark:border-slate-700 dark:bg-[#111A16]">
                  <div className="border-b border-[#EBF0ED] px-3 py-2.5 dark:border-slate-800">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {user?.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user?.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4" />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
