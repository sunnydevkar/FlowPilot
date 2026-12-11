
"use client";

import { useEffect, useState, type FormEvent } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import {
  updateUserProfile,
  changeUserPassword,
} from "../../lib/api";

import { API_BASE_URL } from "../../lib/api-config";

const SETTINGS_STORAGE_KEY = "flowpilot_user_settings";

type UserProfile = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  department: string;
  phone: string;
};

type UserPreferences = {
  workspace: string;
  emailNotifications: boolean;
  approvalAlerts: boolean;
  weeklyReport: boolean;
};

const DEFAULT_PREFERENCES: UserPreferences = {
  workspace: "FlowPilot Workspace",
  emailNotifications: true,
  approvalAlerts: true,
  weeklyReport: false,
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");

  const [workspace, setWorkspace] = useState(
    DEFAULT_PREFERENCES.workspace
  );

  const [emailNotifications, setEmailNotifications] = useState(
    DEFAULT_PREFERENCES.emailNotifications
  );

  const [approvalAlerts, setApprovalAlerts] = useState(
    DEFAULT_PREFERENCES.approvalAlerts
  );

  const [weeklyReport, setWeeklyReport] = useState(
    DEFAULT_PREFERENCES.weeklyReport
  );

  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Password states
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Load browser-specific preferences
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const storedPreferences = localStorage.getItem(
        SETTINGS_STORAGE_KEY
      );

      if (storedPreferences) {
        const parsed: Partial<UserPreferences> = JSON.parse(
          storedPreferences
        );

        setWorkspace(
          typeof parsed.workspace === "string"
            ? parsed.workspace
            : DEFAULT_PREFERENCES.workspace
        );

        setEmailNotifications(
          typeof parsed.emailNotifications === "boolean"
            ? parsed.emailNotifications
            : DEFAULT_PREFERENCES.emailNotifications
        );

        setApprovalAlerts(
          typeof parsed.approvalAlerts === "boolean"
            ? parsed.approvalAlerts
            : DEFAULT_PREFERENCES.approvalAlerts
        );

        setWeeklyReport(
          typeof parsed.weeklyReport === "boolean"
            ? parsed.weeklyReport
            : DEFAULT_PREFERENCES.weeklyReport
        );
      }
    } catch {
      console.error("Unable to load saved preferences.");
    } finally {
      setPreferencesLoaded(true);
    }
  }, []);

  /* eslint-enable react-hooks/set-state-in-effect */

  // Save preferences whenever they change
  useEffect(() => {
    if (!preferencesLoaded) return;

    const preferences: UserPreferences = {
      workspace,
      emailNotifications,
      approvalAlerts,
      weeklyReport,
    };

    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(preferences)
      );
    } catch {
      console.error("Unable to save browser preferences.");
    }
  }, [
    preferencesLoaded,
    workspace,
    emailNotifications,
    approvalAlerts,
    weeklyReport,
  ]);

  // Load profile from backend
  useEffect(() => {
    async function fetchProfile() {
      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        setError("Please login again.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/accounts/profile/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to load profile."
          );
        }

        const userData: UserProfile = data;

        setProfile(userData);
        setFirstName(userData.first_name || "");
        setLastName(userData.last_name || "");
        setEmail(userData.email || "");
        setDepartment(userData.department || "");
        setPhone(userData.phone || "");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  // Update profile
  async function handleSave() {
    setError("");
    setSaved(false);

    if (!firstName.trim()) {
      setError("First name cannot be empty.");
      return;
    }

    if (!lastName.trim()) {
      setError("Last name cannot be empty.");
      return;
    }

    setSaving(true);

    try {
      const updatedProfile = await updateUserProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        department: department.trim(),
        phone: phone.trim(),
      });

      setProfile(updatedProfile);

      setFirstName(updatedProfile.first_name || "");
      setLastName(updatedProfile.last_name || "");
      setEmail(updatedProfile.email || email);
      setDepartment(updatedProfile.department || "");
      setPhone(updatedProfile.phone || "");

      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Profile update failed."
      );
    } finally {
      setSaving(false);
    }
  }

  // Change password
  async function handlePasswordChange(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from current password."
      );
      return;
    }

    setPasswordSaving(true);

    try {
      const response = await changeUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setPasswordMessage(
        response.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "Password change failed."
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Settings
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your profile, workspace and preferences.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
            Loading profile...
          </div>
        ) : (
          <>
            {error && (
              <div className="whitespace-pre-line rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Profile Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Profile Settings
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Update your personal information.
              </p>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    First Name
                  </label>

                  <input
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setSaved(false);
                    }}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Last Name
                  </label>

                  <input
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setSaved(false);
                    }}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Email Address
                  </label>

                  <input
                    type="email"
                    value={email}
                    readOnly
                    className={`${inputClass} cursor-not-allowed bg-gray-100 text-gray-500`}
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    Email cannot be changed currently.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Department
                  </label>

                  <input
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      setSaved(false);
                    }}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Phone
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setSaved(false);
                    }}
                    maxLength={15}
                    className={inputClass}
                  />
                </div>
              </div>

              {profile && (
                <p className="mt-4 text-xs text-gray-400">
                  Account Role: {profile.role}
                </p>
              )}
            </section>

            {/* Workspace Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Workspace Preferences
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Configure your workspace details.
              </p>

              <div className="mt-5 max-w-md">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Workspace Name
                </label>

                <input
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  className={inputClass}
                  maxLength={100}
                />

                <p className="mt-2 text-xs text-gray-400">
                  Saved in this browser only. This preference is not
                  synced across devices.
                </p>
              </div>
            </section>

            {/* Notification Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Notification Settings
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Choose which notifications you want to receive.
              </p>

              <div className="mt-5 space-y-5">
                <label className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Email Notifications
                    </p>

                    <p className="text-xs text-gray-500">
                      Receive important updates through email.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={emailNotifications}
                    onChange={(e) =>
                      setEmailNotifications(e.target.checked)
                    }
                    className="h-5 w-5 accent-blue-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Approval Alerts
                    </p>

                    <p className="text-xs text-gray-500">
                      Get notified when an approval requires your attention.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={approvalAlerts}
                    onChange={(e) =>
                      setApprovalAlerts(e.target.checked)
                    }
                    className="h-5 w-5 accent-blue-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Weekly Reports
                    </p>

                    <p className="text-xs text-gray-500">
                      Receive a weekly workflow activity summary.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={weeklyReport}
                    onChange={(e) =>
                      setWeeklyReport(e.target.checked)
                    }
                    className="h-5 w-5 accent-blue-600"
                  />
                </label>
              </div>

              <p className="mt-5 text-xs text-gray-400">
                Preferences are saved in this browser. Actual email
                notifications require a separate notification service.
              </p>
            </section>

            {/* Security Settings */}
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Security Settings
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Manage your account security.
              </p>

              <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Password
                  </p>

                  <p className="text-xs text-gray-500">
                    Keep your account secure with a strong password.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordForm(!showPasswordForm);
                    setPasswordError("");
                    setPasswordMessage("");
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {showPasswordForm
                    ? "Cancel"
                    : "Change Password"}
                </button>
              </div>

              {passwordMessage && (
                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                  {passwordMessage}
                </div>
              )}

              {passwordError && (
                <div className="mt-4 whitespace-pre-line rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {passwordError}
                </div>
              )}

              {showPasswordForm && (
                <form
                  onSubmit={handlePasswordChange}
                  className="mt-6 max-w-md space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Current Password
                    </label>

                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) =>
                        setCurrentPassword(e.target.value)
                      }
                      className={inputClass}
                      placeholder="Enter current password"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      New Password
                    </label>

                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) =>
                        setNewPassword(e.target.value)
                      }
                      className={inputClass}
                      placeholder="Enter new password (minimum 8 characters)"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Confirm New Password
                    </label>

                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      className={inputClass}
                      placeholder="Confirm new password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {passwordSaving
                      ? "Updating Password..."
                      : "Update Password"}
                  </button>
                </form>
              )}
            </section>

            {/* Save Profile Button */}
            <div className="flex items-center justify-end gap-4">
              {saved && (
                <p className="text-sm font-medium text-green-600">
                  Profile updated successfully!
                </p>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
