import { cookies } from "next/headers";
import { Suspense } from "react";

import { ReviewManagement } from "@/modules/review";
import { ReviewsRex, ReviewsRexSkeleton } from "@/modules/review/presentation/components/ReviewsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Đánh giá sản phẩm" };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <ReviewManagement />;
  return (
    <Suspense fallback={<ReviewsRexSkeleton />}>
      <ReviewsRex searchParams={searchParams} />
    </Suspense>
  );
}
