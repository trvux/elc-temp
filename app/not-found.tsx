import Link from "next/link";

import { buttonVariants } from "@/shared/components/ui/button";

export default function NotFound() {
  return (
    <main>
      <h1>Trang không tồn tại</h1>
      <p>Đường dẫn bạn đang truy cập không tồn tại hoặc đã được di chuyển sang địa chỉ mới.</p>
      <Link href="/" className={buttonVariants()}>
        Quay lại trang chủ
      </Link>
    </main>
  );
}
