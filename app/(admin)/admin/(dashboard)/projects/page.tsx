import { cookies } from "next/headers";
import { Suspense } from "react";

import { ProjectManagement } from "@/modules/project";
import { ProjectsRex, ProjectsRexSkeleton } from "@/modules/project/presentation/components/ProjectsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Dự án" };

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ProjectManagement />;
  return (
    <Suspense fallback={<ProjectsRexSkeleton />}>
      <ProjectsRex searchParams={searchParams} />
    </Suspense>
  );
}
