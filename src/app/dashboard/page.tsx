import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/dashboard/dashboard-shell";

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: recentProjects, count: projectCount }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("plan, credits")
        .eq("id", user.id)
        .single(),
      supabase
        .from("projects")
        .select("id, name, updated_at, settings")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(6),
    ]);

  const email = user.email ?? "";
  const rawPrefix = email.split("@")[0] || "melvin";
  const displayName = rawPrefix.replace(/[0-9._-]+$/g, "") || "melvin";

  return (
    <DashboardShell
      displayName={displayName}
      email={email}
      plan={profile?.plan ?? "free"}
      credits={profile?.credits ?? 20}
      projectCount={projectCount ?? 0}
      recentProjects={(recentProjects ?? []).map((p) => ({ id: p.id, name: p.name, updated_at: p.updated_at, photoPath: (p.settings as unknown as { photoPath?: string } | null)?.photoPath ?? null }))}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-neutral-500">
          Loading your dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
