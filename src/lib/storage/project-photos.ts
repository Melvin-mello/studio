import { createClient } from "@/lib/supabase/client";

const BUCKET = "project-photos";

export type EditorSettings = {
  rotation: number;
  flipped: boolean;
  brightness: number;
  contrast: number;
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

  const { error } = await supabase
    .from("projects")
    .update({
      settings: { ...settings, photoPath },
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }
}
