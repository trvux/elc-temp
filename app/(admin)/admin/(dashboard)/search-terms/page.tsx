import { cookies } from "next/headers";
import { Suspense } from "react";

import { SearchTerms } from "@/modules/event/presentation/components/SearchTerms";
import {
  SearchTermsRex,
  SearchTermsRexSkeleton,
} from "@/modules/event/presentation/components/SearchTermsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Từ khoá tìm kiếm" };

export default async function SearchTermsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <SearchTerms />;
  return (
    <Suspense fallback={<SearchTermsRexSkeleton />}>
      <SearchTermsRex searchParams={searchParams} />
    </Suspense>
  );
}
