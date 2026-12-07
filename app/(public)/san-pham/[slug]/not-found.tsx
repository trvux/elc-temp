import Link from "next/link";

import { buttonVariants } from "@/shared/components/ui/button";

export default function ProductNotFound() {
  return (
    <main>
      <h1>Không tìm thấy sản phẩm</h1>
      <p>Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.</p>
      <Link href="/san-pham" className={buttonVariants()}>
        Xem tất cả sản phẩm
      </Link>
    </main>
  );
}
