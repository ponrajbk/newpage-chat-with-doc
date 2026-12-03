"use client";

import { useEffect, useState } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { ChatWorkspace } from "@/components/ChatWorkspace";
import { AuthSession, restoreSession, signOutUser } from "@/lib/cognito";

export default function HomePage() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    restoreSession()
      .then((restored) => {
        if (restored) setSession(restored);
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function handleSignOut() {
    signOutUser();
    setSession(null);
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-sm text-ink-muted">
        Checking session...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthenticated={setSession} />;
  }

  return (
    <main className="h-screen flex flex-col overflow-hidden bg-surface">
      <ChatWorkspace
        session={session}
        dark={dark}
        onToggleTheme={() => setDark((prev) => !prev)}
        onSignOut={handleSignOut}
      />
    </main>
  );
}
