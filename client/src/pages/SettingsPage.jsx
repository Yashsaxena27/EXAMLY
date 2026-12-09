import { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, User } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getApiErrorMessage } from '../services/api.js';
import {
  changeUserPassword,
  updateUserProfile,
} from '../services/authService.js';
import { formatDateTime } from '../utils/formatters.js';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileMsg('');
    setProfileErr('');

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setProfileErr('Display name must be at least 2 characters.');
      return;
    }

    setProfileSaving(true);
    try {
      const data = await updateUserProfile({ name: trimmed });
      if (data.user) {
        updateUser(data.user);
      }
      setProfileMsg('Profile name updated successfully.');
    } catch (err) {
      setProfileErr(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');

    if (!currentPassword || newPassword.length < 6) {
      setPasswordErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordErr('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changeUserPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg('Password updated and session refreshed.');
    } catch (err) {
      setPasswordErr(getApiErrorMessage(err, 'Failed to update password.'));
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your profile details, password, and active session security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Profile Card */}
        <section className="examly-card p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Profile Information
              </h2>
              <p className="text-xs text-slate-500">
                Update the display name shown across your workspace.
              </p>
            </div>
          </div>

          <Alert variant="error" message={profileErr} className="mb-4" />
          <Alert variant="success" message={profileMsg} className="mb-4" />

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="examly-input"
              />
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="examly-input bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
              <span>
                Role: <strong className="capitalize text-slate-900">{user?.role}</strong>
              </span>
              {user?.createdAt ? (
                <span>Joined {formatDateTime(user.createdAt)}</span>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="examly-btn-primary"
            >
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        {/* Password Card */}
        <section className="examly-card p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Change Password
              </h2>
              <p className="text-xs text-slate-500">
                Requires your current password to verify identity.
              </p>
            </div>
          </div>

          <Alert variant="error" message={passwordErr} className="mb-4" />
          <Alert variant="success" message={passwordMsg} className="mb-4" />

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="settings-current-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Current password
              </label>
              <input
                id="settings-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="examly-input"
              />
            </div>

            <div>
              <label
                htmlFor="settings-new-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                New password
              </label>
              <input
                id="settings-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="examly-input"
              />
            </div>

            <div>
              <label
                htmlFor="settings-confirm-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Confirm new password
              </label>
              <input
                id="settings-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="examly-input"
              />
            </div>

            <button
              type="submit"
              disabled={passwordSaving}
              className="examly-btn-primary"
            >
              {passwordSaving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      {/* Session Security Summary */}
      <section className="examly-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Session Security Active
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Your session uses an HttpOnly JWT cookie paired with double-submit CSRF token validation.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:self-center">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Protected
        </span>
      </section>
    </div>
  );
}
