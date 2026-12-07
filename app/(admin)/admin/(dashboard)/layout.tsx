import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const user = await getCurrentUser(authRepo);

  if (!user) redirect("/login");
  // "member" is the public role (anyone who signs in via Google/magic link)
  // — admin-panel access is always a deliberate promotion by an existing
  // admin (see modules/admin-users), never automatic. Gated here once for
  // the whole dashboard tree instead of per-page.
  if (user.role === "member") redirect("/");

  // Khung admin (sidebar, topbar) dựng lại ở bước sau của #168.
  return <Suspense fallback={null}>{children}</Suspense>;
}
