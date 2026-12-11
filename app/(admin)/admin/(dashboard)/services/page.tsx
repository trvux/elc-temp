import { cookies } from "next/headers";
import { Suspense } from "react";

import { ServiceManagement } from "@/modules/service";
import { getServicesAction } from "@/modules/service";
import { ServicesRex, ServicesRexSkeleton } from "@/modules/service/presentation/components/ServicesRex";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";
import { connection } from "next/server";

export const metadata = { title: "Quản lý Dịch vụ - ELC Admin" };

async function OldServicesPage() {
  await connection();
  const [{ data: services }, { data: categories }] = await Promise.all([
    getServicesAction(),
    getCategoriesAction(),
  ]);

  return <ServiceManagement initialData={services || []} categories={categories || []} />;
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <OldServicesPage />;
  return (
    <Suspense fallback={<ServicesRexSkeleton />}>
      <ServicesRex searchParams={searchParams} />
    </Suspense>
  );
}
