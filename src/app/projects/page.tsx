import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function createProject(formData: FormData) {
  "use server";
  const name = String(formData.get("name") ?? "").trim() || "Untitled project";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("projects")
    .insert({ user_id: user.id, name });
  if (error) {
    console.error("Create project failed:", error);
    redirect(`/projects?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/projects");
}

async function ProjectList() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (!projects || projects.length === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/70 p-6 text-center">
        <p className="text-sm font-medium text-neutral-700">
          You have no projects yet.
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          Create your first project above to start organizing sessions.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-5 space-y-2.5">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/projects/${project.id}`}
            className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200/90 bg-white px-4 py-3.5 transition hover:border-neutral-300 hover:bg-neutral-50/70"
          >
            <span className="truncate text-sm font-medium text-neutral-900">
              {project.name}
            </span>
            <span className="shrink-0 text-xs text-neutral-500">
              {new Date(project.updated_at).toLocaleDateString()}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function ErrorNotice({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
      Could not create project: {error}
    </p>
  );
}

export default function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="min-h-dvh bg-neutral-50/70 text-neutral-900">
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
                Your projects
              </h1>
              <p className="mt-1 text-xs text-neutral-500">
                Manage saved workspaces and open project notes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
              >
                Dashboard
              </Link>
              <Link
                href="/editor"
                className="rounded-full bg-neutral-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
              >
                Editor
              </Link>
            </div>
          </div>

          <form action={createProject} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <input
              name="name"
              placeholder="Project name"
              className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
            >
              Create project
            </button>
          </form>

          <Suspense fallback={null}>
            <ErrorNotice searchParams={searchParams} />
          </Suspense>

          <Suspense
            fallback={
              <p className="mt-5 text-xs text-neutral-500">
                Loading projects...
              </p>
            }
          >
            <ProjectList />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
