import type { ProductWithRelations } from "@/modules/catalog/domain";

/** Một danh mục trên hub /san-pham: dữ liệu xem trước, cùng hình với bản cũ nhưng khai báo riêng để rex/ không dính component cũ. */
export type ProductHubSection = {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  initialProducts: ProductWithRelations[];
  totalCount: number;
};
