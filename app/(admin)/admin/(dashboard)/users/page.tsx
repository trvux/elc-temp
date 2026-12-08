import { redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { Rebuilding } from "@/shared/components/rebuilding";

export default async function UsersPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");
  if (user.role === "user") redirect("/admin");

  return <Rebuilding name="Quản lý người dùng" />;
}
