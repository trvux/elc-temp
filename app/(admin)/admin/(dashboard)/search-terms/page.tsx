import { cookies } from "next/headers";
import { Suspense } from "react";

import { SearchTerms } from "@/modules/event/presentation/components/SearchTerms";
import {
  SearchTermsRex,
  SearchTermsRexSkeleton,
} from "@/modules/event/presentation/components/SearchTermsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Từ khoá tìm kiếm" };

export default async function SearchTermsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <SearchTerms />;
  return (
    <Suspense fallback={<SearchTermsRexSkeleton />}>
      <SearchTermsRex searchParams={searchParams} />
    </Suspense>
  );
}
