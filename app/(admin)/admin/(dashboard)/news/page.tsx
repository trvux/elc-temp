import { cookies } from "next/headers";
import { Suspense } from "react";

import { NewsManagement } from "@/modules/news/presentation/components/NewsManagement";
import { NewsRex, NewsRexSkeleton } from "@/modules/news/presentation/components/NewsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Tin tức" };

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <NewsManagement />;
  return (
    <Suspense fallback={<NewsRexSkeleton />}>
      <NewsRex searchParams={searchParams} />
    </Suspense>
  );
}
