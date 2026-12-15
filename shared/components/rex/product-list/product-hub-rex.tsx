import Link from "next/link";

import type { CategorySectionData } from "@/shared/components/organisms/layout/user/category-sections-grid";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { ProductCardRex } from "@/shared/components/rex/product-list/product-card-rex";
import { ServiceHead } from "@/shared/components/rex/service/service-head";

/**
 * /san-pham giao diện mới (elc-temp#115): đầu trang rồi mỗi danh mục một Pane (h2) chứa lưới thẻ (h3).
 * Chỉ trình bày; dữ liệu, JSON-LD CollectionPage và metadata do page giữ. `children` là mô tả dài, đặt sau lưới.
 * Hub chỉ xem trước vài sản phẩm mỗi danh mục; liên kết "Xem tất cả" là đường vào danh sách đầy đủ.
 * GAP: dùng tạm ServiceHead (đầu trang có h1 và đường dẫn) vì patterns/ chưa có pane đầu trang.
 */
export function ProductHubRex({ sections, children }: { sections: CategorySectionData[]; children?: React.ReactNode }) {
  const empty = sections.length === 0;
  return (
    <main data-surface="marketing" className="flex flex-col gap-1.5 p-1.5">
      <ServiceHead
        crumbs={[{ label: "Sản phẩm" }]}
        title="Tất cả sản phẩm"
        description={empty ? "Chưa có sản phẩm nào được đăng." : "Máy lạnh, cấp khí tươi, nhà thông minh và máy lọc nước chính hãng. Chọn danh mục để xem đủ mẫu."}
      />
      {empty && (
        <Pane title="Bạn cần tư vấn ngay?" description="Chưa có sản phẩm nào để hiển thị. Gửi bản vẽ hoặc nhắn Zalo, ELC sẽ trả lời bạn.">
          <Link href="/form" className="w-fit text-sm underline underline-offset-4">Gửi bản vẽ</Link>
        </Pane>
      )}
      {sections.map((section) => (
        <Pane
          key={section.categoryId}
          title={section.categoryName}
          action={
            <Link href={`/san-pham/${section.categorySlug}`} prefetch={false} className="shrink-0 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
              Xem tất cả {section.totalCount} sản phẩm
            </Link>
          }
        >
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
            {section.initialProducts.map((product, i) => (
              <li key={product.id} className="flex min-w-0 flex-col">
                <ProductCardRex product={product} priority={i === 0 && section === sections[0]} />
              </li>
            ))}
          </ul>
        </Pane>
      ))}
      {children}
    </main>
  );
}
