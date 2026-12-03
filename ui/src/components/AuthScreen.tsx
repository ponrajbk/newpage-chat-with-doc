"use client";

import { FormEvent, useState } from "react";
import { FileText, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import {
  AuthSession,
  confirmSignUpUser,
  isCognitoConfigured,
  isDemoModeEnabled,
  signInUser,
  signUpUser,
} from "@/lib/cognito";

type AuthMode = "signin" | "signup" | "confirm";

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const cognitoReady = isCognitoConfigured();
  const demoAllowed = isDemoModeEnabled() || !cognitoReady;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === "signin") {
        const session = await signInUser(email.trim(), password);
        onAuthenticated(session);
      } else if (mode === "signup") {
        await signUpUser(email.trim(), password, name);
        setNotice("Verification code sent to your email. Enter it below to confirm your account.");
        setMode("confirm");
      } else {
        await confirmSignUpUser(email.trim(), code);
        setNotice("Account verified. Sign in with your email and password.");
        setMode("signin");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleDemoSignIn() {
    onAuthenticated({
      email: "demo@example.com",
      idToken: "",
      isDemo: true,
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-elevated p-8 shadow-card">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-ink">Chat With Your Docs</h1>
            <p className="text-xs text-ink-muted">Amazon Cognito + Amazon Bedrock Agent</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-muted mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-2 text-sm font-medium rounded-lg transition ${
              mode === "signin"
                ? "bg-surface-elevated text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`py-2 text-sm font-medium rounded-lg transition ${
              mode === "signup" || mode === "confirm"
                ? "bg-surface-elevated text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-status-error/30 bg-status-error/10 px-3 py-2 text-sm text-status-error">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-lg border border-status-success/30 bg-status-success/10 px-3 py-2 text-sm text-status-success">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Display Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}

          {mode !== "confirm" ? (
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper + lower + number"
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Email Verification Code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code from email"
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !cognitoReady}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium py-2.5 text-sm transition"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {mode === "signin"
              ? "Sign In with Cognito"
              : mode === "signup"
                ? "Create Account"
                : "Verify Email"}
          </button>
        </form>

        {!cognitoReady && (
          <p className="mt-4 text-xs text-ink-muted">
            Cognito env vars not set in <code className="font-mono">.env.local</code>. Deploy{" "}
            <code className="font-mono">infra/cognito.yaml</code> or use local demo mode below.
          </p>
        )}

        {demoAllowed && (
          <div className="mt-5 pt-5 border-t border-border-subtle">
            <button
              type="button"
              onClick={handleDemoSignIn}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-muted hover:bg-surface px-3 py-2 text-xs font-medium text-ink transition"
            >
              <ShieldCheck className="h-4 w-4 text-accent" />
              Continue in Local Demo Mode (Mock / Bypass Auth)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
