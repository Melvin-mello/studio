"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const PhotoCanvas = dynamic(
  () => import("@/components/editor/photo-canvas"),
  { ssr: false }
);

const DEFAULT_PROJECT_ID = "7089c29c-f27e-4a14-936c-b5f9898b1e19";

function EditorWorkspace() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId") || DEFAULT_PROJECT_ID;
  const [userId, setUserId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.id) {
        setUserId(data.user.id);
      }
    });
  }, []);

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Editor</h1>
      <PhotoCanvas userId={userId} projectId={projectId} />
    </main>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading editor...</p>}>
      <EditorWorkspace />
    </Suspense>
  );
}
