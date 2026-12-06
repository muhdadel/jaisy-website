import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { LoginForm } from "@/components/admin/login-form";

export default async function AdminLoginPage() {
  if (!env.cmsEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink-950 px-4 text-fg">
        <div className="max-w-md rounded-2xl border border-white/10 p-8">
          <h1 className="text-2xl font-semibold">CMS is not configured</h1>
          <p className="mt-3 text-sm text-white/60">
            Set DATABASE_URL and AUTH_SECRET, run Docker Postgres, then
            npm run db:migrate and npm run db:seed.
          </p>
        </div>
      </main>
    );
  }

  const actor = await getCurrentActor();
  if (actor) redirect("/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-950 px-4 text-fg">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900/70 p-8">
        <p className="text-xs uppercase tracking-[0.25em] text-brand-pink">
          Jaisy
        </p>
        <h1 className="mt-3 text-3xl font-semibold">Admin sign in</h1>
        <p className="mt-2 text-sm text-white/55">
          Only authorised administrators can access the CMS.
        </p>
        <div className="mt-8">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
