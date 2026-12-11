import { cookies } from "next/headers";
import { Suspense } from "react";

import { InquiryManagement } from "@/modules/inquiry";
import {
  InquiriesRex,
  InquiriesRexSkeleton,
} from "@/modules/inquiry/presentation/components/InquiriesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Yêu cầu tư vấn" };

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <InquiryManagement />;
  return (
    <Suspense fallback={<InquiriesRexSkeleton />}>
      <InquiriesRex searchParams={searchParams} />
    </Suspense>
  );
}
