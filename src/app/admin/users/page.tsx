import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const instant = false;

type AdminUser = {
  id: string;
  email: string;
  full_name: string | null;
  plan: string;
  credits: number;
  role: string;
  signed_up_at: string;
  last_sign_in_at: string | null;
  last_seen_at: string | null;
};

export default async function AdminUsersPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: isAdmin } = await supabase.rpc("is_super_admin");

  if (!isAdmin) {
    redirect("/");
  }

  const { data: users, error } = await supabaseAdmin
    .from("admin_user_overview")
    .select("*")
    .order("signed_up_at", { ascending: false });

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-2xl font-semibold">All accounts</h1>
        <p className="mt-4 text-sm text-red-600">{error.message}</p>
      </main>
    );
  }

  const rows = (users ?? []) as AdminUser[];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-2xl font-semibold">All accounts</h1>
      <p className="mt-1 text-sm text-neutral-500">{rows.length} accounts</p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Credits</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Signed up</th>
              <th className="px-4 py-3 font-medium">Last sign in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-neutral-200">
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.full_name ?? "-"}</td>
                <td className="px-4 py-3">{u.plan}</td>
                <td className="px-4 py-3">{u.credits}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3">
                  {new Date(u.signed_up_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  {u.last_sign_in_at
                    ? new Date(u.last_sign_in_at).toLocaleDateString()
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
