"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, {
  AuthForm,
  AuthField,
  AuthSubmit,
  AuthSwitch,
} from "@/components/auth/AuthCard";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Invalid email or password.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your AI Project Manager workspace."
      error={error}
    >
      <AuthForm onSubmit={handleSubmit}>
        <AuthField
          label="Email"
          id="login-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={pending}
        />
        <AuthField
          label="Password"
          id="login-password"
          type="password"
          name="password"
          placeholder="Your password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={pending}
        />
        <AuthSubmit pending={pending} pendingLabel="Signing in…">
          Log in
        </AuthSubmit>
      </AuthForm>

      <AuthSwitch prompt="No account?" href="/signup" linkLabel="Sign up" />
    </AuthCard>
  );
}
