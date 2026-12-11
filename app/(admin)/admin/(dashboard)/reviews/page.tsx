import { cookies } from "next/headers";
import { Suspense } from "react";

import { ReviewManagement } from "@/modules/review";
import { ReviewsRex, ReviewsRexSkeleton } from "@/modules/review/presentation/components/ReviewsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Đánh giá sản phẩm" };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ReviewManagement />;
  return (
    <Suspense fallback={<ReviewsRexSkeleton />}>
      <ReviewsRex searchParams={searchParams} />
    </Suspense>
  );
}
