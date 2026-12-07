import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function renameProject(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await supabase
    .from("projects")
    .update({ name, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath(`/projects/${id}`);
  revalidatePath("/projects");
}

async function saveNote(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await supabase
    .from("projects")
    .update({
      settings: { note },
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath(`/projects/${id}`);
}

async function deleteProject(formData: FormData) {
  "use server";
  const id = String(formData.get("id") ?? "");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath("/projects");
  redirect("/projects");
}

async function ProjectDetails({ id }: { id: string }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, name, updated_at, settings")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!project) {
    notFound();
  }

  const savedNote = (project.settings as { note?: string } | null)?.note ?? "";

  return (
    <>
      <div className="mt-4 rounded border p-4">
        <p className="text-lg font-semibold">{project.name}</p>
        <p className="mt-2 text-sm">
          Last updated: {new Date(project.updated_at).toLocaleString()}
        </p>
      </div>

      <form action={renameProject} className="mt-6 flex gap-2">
        <input type="hidden" name="id" value={project.id} />
        <input
          name="name"
          placeholder="New project name"
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">
          Rename
        </button>
      </form>

      <form action={saveNote} className="mt-6 space-y-2">
        <input type="hidden" name="id" value={project.id} />
        <textarea
          name="note"
          defaultValue={savedNote}
          placeholder="Write a note for this project"
          rows={4}
          className="w-full rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">
          Save settings
        </button>
      </form>

      <form action={deleteProject} className="mt-10">
        <input type="hidden" name="id" value={project.id} />
        <button type="submit" className="rounded border border-red-600 px-4 py-2 text-red-600">
          Delete project
        </button>
      </form>
    </>
  );
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href="/projects" className="inline-block underline">
        Back to projects
      </Link>
      <Suspense fallback={<p className="mt-4">Loading project...</p>}>
        <ProjectDetails id={id} />
      </Suspense>
    </main>
  );
}
