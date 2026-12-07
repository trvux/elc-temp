import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getProductByIdAction } from "@/modules/catalog";
import { Rebuilding } from "@/shared/components/rebuilding";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const { id } = await params;
  const { data: product } = await getProductByIdAction(id);
  if (!product) notFound();

  return <Rebuilding name="Sửa sản phẩm" />;
}
