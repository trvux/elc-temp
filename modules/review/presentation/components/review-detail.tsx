"use client";

import { PhoneIcon } from "lucide-react";
import Link from "next/link";

import { RowDetail } from "@/shared/components/rex/patterns/row-detail";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
import { cn } from "@/shared/lib/utils";

import type { AdminReview } from "../../domain";
import { ReviewStars } from "./review-stars";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

/** Chi tiết một đánh giá (chỉ đọc), mở theo `?id=`. Có số điện thoại để gọi lại khách. */
export function ReviewDetail({ review, closeHref }: { review: AdminReview; closeHref: string }) {
  const phone = review.reviewerPhone;
  return (
    <RowDetail
      title={review.reviewerName}
      description={dateTime(review.createdAt)}
      header={
        <div className="flex flex-wrap items-center gap-2">
          <ReviewStars rating={review.rating} />
          <Badge variant={review.isPublished ? "secondary" : "outline"} className="font-normal">
            {review.isPublished ? "Đang hiện" : "Đã ẩn"}
          </Badge>
        </div>
      }
      closeHref={closeHref}
      actions={(close) => (
        <>
          {phone && (
            <a href={`tel:${phone}`} className={cn(buttonVariants({ variant: "secondary" }), FOCUS, "flex-1 sm:flex-none")}>
              <PhoneIcon aria-hidden />
              Gọi khách
            </a>
          )}
          <Button onClick={close} className={cn("flex-1 sm:flex-none", FOCUS)}>
            Đóng
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Nội dung</h3>
          <p className="text-sm break-words whitespace-pre-wrap">{review.comment || "Khách không viết nội dung."}</p>
        </section>
        <dl className="grid grid-cols-5 gap-x-4 gap-y-2 text-sm">
          <dt className="col-span-2 text-muted-foreground">Số điện thoại</dt>
          <dd className="col-span-3 font-mono text-xs leading-5 break-all">{phone || "Khách không để lại"}</dd>
          <dt className="col-span-2 text-muted-foreground">Sản phẩm</dt>
          <dd className="col-span-3 break-words">
            {review.productId && review.productName ? (
              <Link href={`/admin/products/${review.productId}`} className="underline underline-offset-3">
                {review.productName}
              </Link>
            ) : (
              "Không rõ sản phẩm"
            )}
          </dd>
        </dl>
      </div>
    </RowDetail>
  );
}
