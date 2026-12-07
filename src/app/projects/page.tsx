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

  await supabase.from("projects").insert({ user_id: user.id, name });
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
    return <p className="mt-4">You have no projects yet.</p>;
  }

  return (
    <ul className="mt-4 space-y-2">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/projects/${project.id}`}
            className="block rounded border p-3 hover:bg-gray-100"
          >
            {project.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ProjectsPage() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-bold">Your projects</h1>
      <Link href="/dashboard" className="mt-2 inline-block underline">
        Back to dashboard
      </Link>

      <form action={createProject} className="mt-6 flex gap-2">
        <input
          name="name"
          placeholder="Project name"
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">
          Create project
        </button>
      </form>

      <Suspense fallback={<p className="mt-4">Loading projects...</p>}>
        <ProjectList />
      </Suspense>
    </main>
  );
}
