import { cookies } from "next/headers";
import { Suspense } from "react";

import { ProjectManagement } from "@/modules/project";
import { ProjectsRex, ProjectsRexSkeleton } from "@/modules/project/presentation/components/ProjectsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Dự án" };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <ProjectManagement />;
  return (
    <Suspense fallback={<ProjectsRexSkeleton />}>
      <ProjectsRex searchParams={searchParams} />
    </Suspense>
  );
}
