import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BackgroundRemoverShell from "@/components/background-remover/background-remover-shell";

async function BackgroundRemoverContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <BackgroundRemoverShell />;
}

export default function BackgroundRemoverPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-neutral-500">
          Loading background remover...
        </div>
      }
    >
      <BackgroundRemoverContent />
    </Suspense>
  );
}
