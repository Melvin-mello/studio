import { createClient } from "@/lib/supabase/client";

const BUCKET = "project-photos";

export type EditorSettings = {
  ratioId: string;
  borderColor: string;
  borderSize: number;
  cornerRadius: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  contrast: number;
  saturation: number;
  hue: number;
  brightness?: number;
  exposure?: number;
  highlights?: number;
  shadows?: number;
  temperature?: number;
  sharpness?: number;
  selectedFilter: string;
  caption: string;
  captionColor: string;
  captionFontId: string;
  captionSizeDelta: number;
  activeBadge: string | null;
  badgeBg: string;
  badgeScaleDelta: number;
};

export async function uploadProjectPhoto(
  userId: string,
  projectId: string,
  file: Blob
): Promise<string> {
  const supabase = createClient();
  const path = `${userId}/${projectId}/original.png`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, contentType: "image/png" });

  if (error) {
    throw new Error(error.message);
  }

  return path;
}

export async function getProjectPhotoUrl(path: string): Promise<string> {
  const supabase = createClient();

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error || !data) {
    throw new Error(error?.message ?? "Could not create link");
  }

  return data.signedUrl;
}

export async function saveEditorSettings(
  projectId: string,
  settings: EditorSettings,
  photoPath: string
): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .update({
      settings: { ...settings, photoPath },
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    throw new Error("Project not found. Open a project from the Projects page first.");
  }
}
