import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LandingPage from "@/components/landing/landing-page";

async function HomeContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return <LandingPage />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-neutral-50" />}>
      <HomeContent />
    </Suspense>
  );
}
