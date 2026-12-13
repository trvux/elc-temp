import { cookies } from "next/headers";
import { Suspense } from "react";

import { NewsManagement } from "@/modules/news/presentation/components/NewsManagement";
import { NewsRex, NewsRexSkeleton } from "@/modules/news/presentation/components/NewsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Tin tức" };

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <NewsManagement />;
  return (
    <Suspense fallback={<NewsRexSkeleton />}>
      <NewsRex searchParams={searchParams} />
    </Suspense>
  );
}
