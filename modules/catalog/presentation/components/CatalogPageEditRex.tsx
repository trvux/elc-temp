import { getCatalogPageAction } from "@/modules/catalog/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";

import { CatalogPageEditor } from "./catalog-page-editor";

/** Trang Tất cả sản phẩm (khuôn Biểu mẫu chi tiết, chỉ sửa). */
export async function CatalogPageEditRex() {
  const { data, error } = await getCatalogPageAction();
  if (error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được trang</EmptyTitle>
          <EmptyDescription>{error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
  return <CatalogPageEditor key={data?.updatedAt ?? "moi"} page={data} />;
}
