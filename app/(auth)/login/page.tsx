import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-soft">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-jet-gold">JetGlow</p>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-950">Orbit Condition Maintenance</h1>
          <p className="mt-2 text-sm text-zinc-600">Sign in to document aircraft condition and publish client reports.</p>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}
