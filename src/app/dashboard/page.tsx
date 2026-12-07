import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, credits")
    .eq("id", user.id)
    .single();

  const { count: projectCount } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  return (
    <>
      <p className="mt-4">Signed in as {user.email}</p>
      <p className="mt-2">Plan: {profile?.plan ?? "free"}</p>
      <p className="mt-2">Credits: {profile?.credits ?? 0}</p>
      <p className="mt-2">Projects: {projectCount ?? 0}</p>
      <form action="/logout" method="post" className="mt-6">
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">
          Sign out
        </button>
      </form>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <Suspense fallback={<p className="mt-4">Loading your account...</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}
