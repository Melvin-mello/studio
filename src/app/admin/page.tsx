import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const SUPER_ADMIN_EMAIL = "mainamelvin18@gmail.com";

async function AdminContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if ((user.email ?? "").toLowerCase() !== SUPER_ADMIN_EMAIL) {
    redirect("/dashboard");
  }

  const [{ data: profiles }, { data: logs }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, plan, credits, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("auth_activity_logs")
      .select("id, user_id, email, event_type, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-neutral-950">
            All Accounts ({profiles?.length ?? 0})
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2.5 pr-4 font-medium">Email</th>
                <th className="py-2.5 pr-4 font-medium">Plan</th>
                <th className="py-2.5 pr-4 font-medium">Credits</th>
                <th className="py-2.5 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(profiles ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-medium text-neutral-900">
                    {p.email ?? "—"}
                  </td>
                  <td className="py-3 pr-4 text-neutral-600">{p.plan}</td>
                  <td className="py-3 pr-4 font-mono text-neutral-700">
                    {p.credits}
                  </td>
                  <td className="py-3 text-neutral-500">
                    {new Date(p.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <h2 className="text-base font-bold text-neutral-950">
          Recent Signups &amp; Logins ({logs?.length ?? 0})
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2.5 pr-4 font-medium">Event</th>
                <th className="py-2.5 pr-4 font-medium">Email</th>
                <th className="py-2.5 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(logs ?? []).map((entry) => (
                <tr key={entry.id}>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-800">
                      {entry.event_type}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-medium text-neutral-900">
                    {entry.email ?? "—"}
                  </td>
                  <td className="py-3 text-neutral-500">
                    {new Date(entry.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-dvh bg-neutral-50/70 px-4 py-8 text-neutral-900 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-neutral-500">Super Admin</p>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
              Accounts &amp; Auth Activity
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              Dashboard
            </Link>
            <Link
              href="/"
              className="rounded-full bg-neutral-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              Landing Page
            </Link>
          </div>
        </header>

        <Suspense
          fallback={
            <div className="rounded-3xl border border-neutral-200/90 bg-white p-6 text-xs text-neutral-500 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              Loading admin records...
            </div>
          }
        >
          <AdminContent />
        </Suspense>
      </div>
    </div>
  );
}
