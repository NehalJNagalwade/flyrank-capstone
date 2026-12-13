import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Lock, Mail, Shield, UserCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getSupabaseStatus } from "../services/supabaseClient";
import type { ThemeMode, UserRole } from "../types/niexcord";
import { NiexLogo } from "../components/NiexLogo";
import { ThemeToggle } from "../components/ThemeToggle";

interface LoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (role: UserRole) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  theme,
  onToggleTheme,
  onAuthenticated,
}) => {
  const {
    login,
    signup,
    loginDemo,
    requestPasswordReset,
    isLoading,
    authError,
    clearError,
  } = useAuth();
  const [portal, setPortal] = useState<UserRole>("user");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [forgotOpen, setForgotOpen] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [resetEmail, setResetEmail] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  const sbStatus = getSupabaseStatus();

  const handlePortalSwitch = (nextPortal: UserRole) => {
    setPortal(nextPortal);
    setMode("signin");
    setForgotOpen(false);
    setResetError(null);
    setResetSentTo(null);
    clearError();
  };

  const handleOpenForgot = () => {
    setForgotOpen(true);
    setResetError(null);
    setResetSentTo(null);
    clearError();
    if (identifier.includes("@")) {
      setResetEmail(identifier.trim());
    }
  };

  const handleBackToLogin = () => {
    setForgotOpen(false);
    setResetError(null);
    setResetSentTo(null);
    clearError();
  };

  const handleResetSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = resetEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setResetError("Please enter a valid email address.");
      setResetSentTo(null);
      return;
    }

    setResetError(null);
    const ok = await requestPasswordReset(trimmed);
    if (ok) {
      setResetSentTo(trimmed);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (portal === "user" && mode === "signup") {
      const ok = await signup(displayName, handle, identifier, password);
      if (ok) onAuthenticated("user");
      return;
    }
    const ok = await login(identifier, password, portal);
    if (ok) onAuthenticated(portal);
  };

  const handleDemo = async (demoRole: UserRole) => {
    const ok = await loginDemo(demoRole);
    if (ok) onAuthenticated(demoRole);
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-white px-4 py-6 text-neutral-950 dark:bg-black dark:text-neutral-50">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <NiexLogo size={28} />
          <span className="font-display text-base font-bold tracking-tight">Niexcord</span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="mx-auto my-8 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#262626] dark:bg-[#121212]">
        <div className="mb-5 text-center">
          <h1 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
            {forgotOpen
              ? "Reset your password"
              : portal === "admin"
                ? "Admin Portal Login"
                : "Sign in to Niexcord"}
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            An element of connection ·{" "}
            {sbStatus.configured ? "Supabase Auth" : "Local Session Mode"}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Authentication portal"
          className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-[#262626] dark:bg-black"
        >
          <button
            type="button"
            role="tab"
            aria-selected={portal === "user"}
            onClick={() => handlePortalSwitch("user")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              portal === "user"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-[#191919] dark:text-white"
                : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>User Portal</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portal === "admin"}
            onClick={() => handlePortalSwitch("admin")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              portal === "admin"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-[#191919] dark:text-white"
                : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Admin Portal</span>
          </button>
        </div>

        {forgotOpen ? (
          <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              Enter your {portal === "admin" ? "administrator" : "account"} email address and
              we&apos;ll send a password reset link.
            </p>

            <div>
              <label
                htmlFor="reset-email"
                className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder={portal === "admin" ? "admin@niexcord.app" : "neix@niexcord.app"}
                aria-label="Reset email address"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
              />
            </div>

            {(resetError || authError) && (
              <p role="alert" className="text-xs text-red-500">
                {resetError || authError}
              </p>
            )}

            {resetSentTo && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Password reset link sent to {resetSentTo}. Check your inbox.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isLoading ? "Sending..." : "Send Reset Link"}</span>
            </button>

            <button
              type="button"
              onClick={handleBackToLogin}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-black"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Login</span>
            </button>
          </form>
        ) : (
          <>
            {portal === "user" && (
              <div className="mb-4 flex items-center justify-center gap-4 border-b border-neutral-200 pb-3 text-xs dark:border-[#262626]">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    clearError();
                  }}
                  className={`font-semibold ${
                    mode === "signin"
                      ? "text-neutral-950 underline underline-offset-4 dark:text-white"
                      : "text-neutral-500"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    clearError();
                  }}
                  className={`font-semibold ${
                    mode === "signup"
                      ? "text-neutral-950 underline underline-offset-4 dark:text-white"
                      : "text-neutral-500"
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {portal === "user" && mode === "signup" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Display name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Nehal Nagalwade"
                      required
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="signup-handle"
                      className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Handle
                    </label>
                    <input
                      id="signup-handle"
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@neix"
                      required
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-identifier"
                  className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  {portal === "admin"
                    ? "Admin email or handle"
                    : mode === "signup"
                      ? "Email address"
                      : "Email or @username"}
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    portal === "admin" ? "admin@niexcord.app" : "neix@niexcord.app or @neix"
                  }
                  required
                  autoComplete="username"
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                />
                {(portal === "admin" || mode === "signin") && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleOpenForgot}
                      className="text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-950 hover:underline dark:text-neutral-400 dark:hover:text-white"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>

              {authError && (
                <p role="alert" className="text-xs text-red-500">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isLoading
                    ? "Verifying..."
                    : portal === "admin"
                      ? "Sign in to Admin Portal"
                      : mode === "signup"
                        ? "Create Account"
                        : "Sign In"}
                </span>
              </button>
            </form>
          </>
        )}

        <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-[#262626]">
          <p className="mb-2.5 text-center text-[11px] font-medium text-neutral-500">
            Quick preview access
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleDemo("user")}
              className="rounded-lg border border-neutral-200 bg-neutral-50 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#171717]"
            >
              Demo User
            </button>
            <button
              type="button"
              onClick={() => void handleDemo("admin")}
              className="rounded-lg border border-neutral-200 bg-neutral-50 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#171717]"
            >
              Demo Admin
            </button>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-neutral-500">
        © 2026 Nehal Nagalwade · Niexcord Web 1.5.0
      </footer>
    </div>
  );
};
