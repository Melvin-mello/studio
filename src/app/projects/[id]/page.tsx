import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import ConfirmDeleteButton from "@/components/confirm-delete-button";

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

async function ProjectDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
    <div className="mt-5 space-y-6">
      <div className="rounded-2xl border border-neutral-200/90 bg-neutral-50/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
            {project.name}
          </h1>
          <Link
            href={`/editor?projectId=${encodeURIComponent(project.id)}`}
            className="rounded-full bg-neutral-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            Open in Editor
          </Link>
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Last updated: {new Date(project.updated_at).toLocaleString()}
        </p>
      </div>

      <form action={renameProject} className="flex flex-col gap-2.5 sm:flex-row">
        <input type="hidden" name="id" value={project.id} />
        <input
          name="name"
          placeholder="New project name"
          className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          Rename
        </button>
      </form>

      <form action={saveNote} className="space-y-2.5">
        <label className="block text-xs font-medium text-neutral-700">
          Project Note
        </label>
        <input type="hidden" name="id" value={project.id} />
        <textarea
          name="note"
          defaultValue={savedNote}
          placeholder="Write a note for this project"
          rows={4}
          className="w-full rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          Save settings
        </button>
      </form>

      <div className="border-t border-neutral-200/80 pt-5">
        <form action={deleteProject}>
          <input type="hidden" name="id" value={project.id} />
          <ConfirmDeleteButton />
        </form>
      </div>
    </div>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-dvh bg-neutral-50/70 text-neutral-900">
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:p-8">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
          >
            Back to projects
          </Link>
          <Suspense
            fallback={
              <p className="mt-5 text-xs text-neutral-500">
                Loading project...
              </p>
            }
          >
            <ProjectDetails params={params} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
