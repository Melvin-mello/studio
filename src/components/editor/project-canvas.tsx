"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import {
  getProjectPhotoUrl,
  type EditorSettings,
} from "@/lib/storage/project-photos";

const PhotoCanvas = dynamic(() => import("@/components/editor/photo-canvas"), {
  ssr: false,
});

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      title?: string;
      settings: Partial<EditorSettings> | null;
      photoUrl: string | null;
    };

export default function ProjectCanvas({
  userId,
  projectId,
}: {
  userId?: string;
  projectId?: string;
}) {
  const [state, setState] = useState<LoadState>(
    projectId
      ? { status: "loading" }
      : { status: "ready", settings: null, photoUrl: null }
  );

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("projects")
        .select("name, settings")
        .eq("id", projectId)
        .maybeSingle();

      if (cancelled) return;

      if (error || !data) {
        setState({
          status: "error",
          message: "Project not found. Open one from the Projects page.",
        });
        return;
      }

      const saved = (data.settings ?? {}) as Partial<EditorSettings> & {
        photoPath?: string;
      };
      const { photoPath, ...settings } = saved;

      let photoUrl: string | null = null;
      if (photoPath) {
        try {
          photoUrl = await getProjectPhotoUrl(photoPath);
        } catch (e) {
          if (!cancelled) {
            setState({
              status: "error",
              message: `Could not open the saved photo: ${
                e instanceof Error ? e.message : "unknown error"
              }`,
            });
          }
          return;
        }
      }

      if (cancelled) return;

      setState({
        status: "ready",
        title: data.name,
        settings: Object.keys(settings).length > 0 ? settings : null,
        photoUrl,
      });
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (state.status === "loading") {
    return <p className="p-6 text-sm text-neutral-500">Loading project...</p>;
  }

  if (state.status === "error") {
    return <p className="p-6 text-sm text-red-600">{state.message}</p>;
  }

  return (
    <PhotoCanvas
      userId={userId}
      projectId={projectId}
      projectTitle={state.title}
      initialSettings={state.settings}
      initialPhotoUrl={state.photoUrl}
      embedded
    />
  );
}
