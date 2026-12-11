import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import { removeUser } from "../utils/userSlice";
import TopHeader from "../components/Dashboard/TopHeader";
import Sidebar from "../components/Dashboard/Sidebar";
import {
  Shield,\n  Sliders,
  KeyRound,
  Trash2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Save,
} from "lucide-react";

const Settings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("security");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match!" });
      return;
    }
    if (newPassword.length < 8) {
      setMessage({
        type: "error",
        text: "Password must be at least 8 characters long with uppercase, lowercase, number, and special symbol.",
      });
      return;
    }

    try {
      setPasswordLoading(true);
      setMessage({ type: "", text: "" });
      const res = await api.patch("/profile/password", {
        currentPassword,
        newPassword,
      });
      setMessage({
        type: "success",
        text: res.data?.message || "Password updated successfully!",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || err.response?.data || err.message || "Failed to update password",
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/logout/all", {});
      dispatch(removeUser());
      navigate("/login");
    } catch {\n      setMessage({ type: "error", text: "Could not sign out all devices. Try again." });
    }
  };

  const tabs = [
    { id: "security", label: "Security & Password", icon: KeyRound },
    { id: "danger", label: "Account Control", icon: Shield },
  ];

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#070913] text-slate-100 selection:bg-rose-500 selection:text-white">
      {/* Fixed Top Header */}
      <TopHeader />

      {/* Main Layout Container */}
      <div className="flex-1 flex overflow-hidden max-w-[1720px] w-full mx-auto">
        {/* Left Navigation Sidebar */}
        <Sidebar />

        {/* Center Main Settings Area - Scrolls internally */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto h-full max-w-5xl">
          {/* Header Title */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-400 via-rose-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-3">
              <Sliders className="w-8 h-8 text-amber-400" /> Account Settings
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Change your password or sign out all devices.
            </p>
          </div>

          {/* Feedback Alert Toast */}
          {message.text && (
            <div
              className={`p-4 rounded-2xl mb-6 text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-xl transition-all ${
                message.type === "success"
                  ? "bg-emerald-950/80 border border-emerald-500/40 text-emerald-300"
                  : "bg-rose-950/80 border border-rose-500/40 text-rose-300"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Settings Tabs & Content */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Tabs Menu */}
            <div className="md:col-span-4 space-y-2">
              <div className="bg-[#0b0f1d]/90 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-3 shadow-xl">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-purple-600/20 text-white border border-rose-500/30 shadow-md"
                          : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          isActive ? "text-rose-400" : "text-slate-500"
                        }`}
                      />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Info Box */}
              <div className="bg-[#0b0f1d]/60 border border-white/[0.06] rounded-3xl p-5 shadow-lg hidden md:block">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300 mb-2">
                  <Sparkles className="w-4 h-4 text-amber-400" /> DevTinder Security
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Your credentials and password hashes are encrypted with salted Bcrypt. Tokens expire securely in 24 hours.
                </p>
              </div>
            </div>

            {/* Right Tab Content Panel */}
            <div className="md:col-span-8">
              {/* TAB 1: SECURITY & PASSWORD */}
              {activeTab === "security" && (
                <div className="bg-[#0b0f1d]/90 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-amber-400" /> Change Password
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Ensure your account is using a strong, unique password.
                    </p>
                  </div>

                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-[#111628] border border-white/[0.08] focus:border-rose-500 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 chars, 1 uppercase, 1 symbol"
                          className="w-full bg-[#111628] border border-white/[0.08] focus:border-rose-500 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="w-full bg-[#111628] border border-white/[0.08] focus:border-rose-500 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={passwordLoading}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 text-white text-xs font-bold shadow-lg shadow-rose-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                    >
                      {passwordLoading ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Update Password
                    </button>
                  </form>

                                  </div>
              )}

              {/* TAB 5: DANGER ZONE */}
              {activeTab === "danger" && (
                <div className="bg-[#0b0f1d]/90 backdrop-blur-xl border border-rose-500/20 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-rose-400 flex items-center gap-2">
                      <Shield className="w-5 h-5" /> Account Control & Danger Zone
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Manage your account sessions.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-white">
                          Log out all devices
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Ends every active session for your account.
                        </p>
                      </div>
                      <button
                        onClick={handleLogout}
                        className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Log out all devices
                      </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-rose-300">
                          Delete DevTinder Account
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Account deletion is unavailable.
                        </p>
                      </div>
                      <button
                        disabled
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-lg shadow-rose-950 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Settings;
\n\n\n\n\n\n\n