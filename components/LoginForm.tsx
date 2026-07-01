"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Chrome } from "lucide-react";
import { Button } from "@/components/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setLoading(false);
      setError("Supabase is not configured locally. Use Demo Admin below to view the MVP now.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (authError) {
      setError(authError.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  async function signInWithGoogle() {
    setLoading(true);
    setError("");

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setLoading(false);
      setError("Supabase is not configured locally. Use Demo Admin below to view the MVP now.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        queryParams: {
          access_type: "offline",
          prompt: "select_account"
        }
      }
    });

    if (authError) {
      setLoading(false);
      setError(authError.message);
    }
  }

  return (
    <div className="space-y-5">
      <form action="/api/auth/demo" method="post" className="rounded-md border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-zinc-950">Local demo mode</p>
        <p className="mt-1 text-sm text-zinc-700">Use this when Supabase Auth is not set up yet.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <button name="role" value="ADMIN" className="min-h-11 rounded-md bg-jet-gold px-3 text-sm font-semibold text-black" type="submit">
            Demo Admin
          </button>
          <button name="role" value="TECHNICIAN" className="min-h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold" type="submit">
            Technician
          </button>
          <button name="role" value="CLIENT_VIEWER" className="min-h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold" type="submit">
            Client
          </button>
        </div>
      </form>
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-zinc-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Supabase Auth</span>
        </div>
      </div>
      <Button type="button" variant="secondary" className="w-full gap-2" onClick={signInWithGoogle} disabled={loading}>
        <Chrome className="h-4 w-4" />
        Continue with Google
      </Button>
      <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          className="field mt-1"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          className="field mt-1"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </div>
      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <Button className="w-full" disabled={loading}>
        {loading ? "Signing in..." : "Sign in"}
      </Button>
      </form>
    </div>
  );
}
