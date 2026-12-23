import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Bell, Palette, LogOut, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authApi, getErrorMessage } from '../services/api';

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [theme, setTheme] = useState(user?.preferences?.theme || 'light');
  const [currency, setCurrency] = useState(user?.preferences?.currency || 'INR');
  const [notifPrefs, setNotifPrefs] = useState({
    expiringToday: user?.preferences?.notifications?.expiringToday ?? true,
    expiringSoon: user?.preferences?.notifications?.expiringSoon ?? true,
    expired: user?.preferences?.notifications?.expired ?? true,
    lowStock: user?.preferences?.notifications?.lowStock ?? true,
    recipeSuggestions: user?.preferences?.notifications?.recipeSuggestions ?? true,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        preferences: {
          theme,
          currency,
          notifications: notifPrefs,
        },
      });
      updateUser(res.user);
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, security, notifications, and appearance preferences.
        </p>
      </div>

      {/* Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="card space-y-6 p-6">
        <div className="flex items-center gap-2.5 border-b border-[#EBF0ED] pb-3 dark:border-slate-800">
          <User className="h-5 w-5 text-forest-700 dark:text-forest-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Profile Information
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input value={user?.email || ''} disabled className="input opacity-70" />
          </div>
        </div>

        {/* Appearance */}
        <div className="border-t border-[#EBF0ED] pt-5 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2">
            <Palette className="h-4 w-4 text-forest-700 dark:text-forest-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance &amp; Currency</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Theme</label>
              <select value={theme} onChange={(e) => setTheme(e.target.value)} className="input">
                <option value="light">Light (Default)</option>
                <option value="dark">Dark</option>
                <option value="system">System Preference</option>
              </select>
            </div>
            <div>
              <label className="label">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="border-t border-[#EBF0ED] pt-5 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2">
            <Bell className="h-4 w-4 text-forest-700 dark:text-forest-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Notification Preferences
            </h3>
          </div>
          <div className="space-y-2.5">
            {[
              { key: 'expiringToday', label: 'Items expiring today' },
              { key: 'expiringSoon', label: 'Items expiring within 3 days' },
              { key: 'expired', label: 'Items past recorded expiry date' },
              { key: 'lowStock', label: 'Low stock alerts' },
              { key: 'recipeSuggestions', label: 'Daily recipe suggestions' },
            ].map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#EBF0ED] px-4 py-2.5 text-sm dark:border-slate-800"
              >
                <span className="text-slate-700 dark:text-slate-200">{label}</span>
                <input
                  type="checkbox"
                  checked={notifPrefs[key]}
                  onChange={(e) =>
                    setNotifPrefs((p) => ({ ...p, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-600"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Preferences
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="card space-y-4 p-6">
        <div className="flex items-center gap-2.5 border-b border-[#EBF0ED] pb-3 dark:border-slate-800">
          <Lock className="h-5 w-5 text-forest-700 dark:text-forest-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingPassword} className="btn-secondary">
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>

      {/* Sign Out */}
      <div className="card flex items-center justify-between p-6">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Sign out</h2>
          <p className="text-xs text-slate-500">End your current session on this browser.</p>
        </div>
        <button type="button" onClick={handleLogout} className="btn-danger">
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}
