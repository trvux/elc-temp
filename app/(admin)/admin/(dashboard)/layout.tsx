import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { countInquiriesAction } from "@/modules/inquiry";
import { AdminShell } from "@/shared/components/patterns/admin-shell";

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

  const { data: newInquiries } = await countInquiriesAction({ status: "new" });
  // Giữ trạng thái thu gọn Sidebar qua lần tải trang (shadcn ghi cookie này khi bấm ⌘B / nút).
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <AdminShell
      user={{
        // username is empty for any account created via Google/magic link.
        name: user.name || user.username || user.email,
        email: user.email,
        avatar: user.avatarUrl,
        role: user.role,
      }}
      newInquiries={newInquiries ?? 0}
      sidebarOpen={sidebarOpen}
    >
      <Suspense fallback={null}>{children}</Suspense>
    </AdminShell>
  );
}
