"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard, {
  AuthForm,
  AuthField,
  AuthSubmit,
  AuthSwitch,
} from "@/components/auth/AuthCard";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function update(field) {
    return (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not create the account.");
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
      title="Create your account"
      subtitle="Start turning client messages into structured plans."
      error={error}
    >
      <AuthForm onSubmit={handleSubmit}>
        <AuthField
          label="Name"
          id="signup-name"
          type="text"
          name="name"
          placeholder="Your name"
          autoComplete="name"
          required
          value={form.name}
          onChange={update("name")}
          disabled={pending}
        />
        <AuthField
          label="Email"
          id="signup-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          value={form.email}
          onChange={update("email")}
          disabled={pending}
        />
        <AuthField
          label="Password"
          id="signup-password"
          type="password"
          name="password"
          placeholder="Min 8 characters"
          autoComplete="new-password"
          minLength={8}
          required
          value={form.password}
          onChange={update("password")}
          disabled={pending}
        />
        <AuthSubmit pending={pending} pendingLabel="Creating account…">
          Sign up
        </AuthSubmit>
      </AuthForm>

      <AuthSwitch prompt="Already registered?" href="/login" linkLabel="Log in" />
    </AuthCard>
  );
}
