import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { ProductForm, getProductByIdAction } from "@/modules/catalog";
import {
  ProductEditRex,
  productEditTitle,
} from "@/modules/catalog/presentation/components/ProductEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await productEditTitle((await params).id) };
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const { id } = await params;
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value === ADMIN_UI_NEW) return <ProductEditRex id={id} />;

  const { data: product } = await getProductByIdAction(id, { withAuth: true });
  if (!product) notFound();

  return <ProductForm mode="edit" product={product} currentUserRole={user.role} />;
}
