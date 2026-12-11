import { Badge } from "@/shared/components/rex/ui/badge";

import { PRODUCT_STATUS, PRODUCT_STATUS_MAP, type ProductStatus } from "../../domain/constants";

/** Chờ duyệt cần người duyệt để ý nên đậm; đang hiển thị bình thường; nháp, ngừng bán nhạt. */
export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const variant =
    status === PRODUCT_STATUS.PROPOSED
      ? "default"
      : status === PRODUCT_STATUS.PUBLISHED
        ? "secondary"
        : "outline";
  return (
    <Badge variant={variant} className="font-normal">
      {PRODUCT_STATUS_MAP[status] ?? status}
    </Badge>
  );
}
