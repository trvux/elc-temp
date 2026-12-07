import { redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { Rebuilding } from "@/shared/components/rebuilding";

export default async function NewProductPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  return <Rebuilding name="Thêm sản phẩm" />;
}
