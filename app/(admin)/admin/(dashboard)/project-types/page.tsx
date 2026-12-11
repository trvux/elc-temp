import { cookies } from "next/headers";
import { Suspense } from "react";

import { ProjectTypeManagement } from "@/modules/project-type";
import {
  ProjectTypesRex,
  ProjectTypesRexSkeleton,
} from "@/modules/project-type/presentation/components/ProjectTypesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Loại công trình" };

export default async function ProjectTypesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ProjectTypeManagement />;
  return (
    <Suspense fallback={<ProjectTypesRexSkeleton />}>
      <ProjectTypesRex searchParams={searchParams} />
    </Suspense>
  );
}
