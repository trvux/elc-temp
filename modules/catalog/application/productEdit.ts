import { PRODUCT_STATUS, type ProductStatus } from "../domain/constants";

/**
 * Trang sửa sản phẩm (khuôn Biểu mẫu chi tiết): nút đổi trạng thái theo trạng thái hiện tại
 * và quyền. Khớp luật Go: draft → proposed (content:write); proposed → published/draft,
 * published ↔ archived (content:publish). Chỉ để ẩn nút; Go vẫn chặn.
 */
export type StatusActionKind = "submit" | "approve" | "reject" | "archive" | "unarchive";

export interface StatusAction {
  kind: StatusActionKind;
  label: string;
  /** Nút chính (nền đậm); còn lại là nút phụ. */
  primary: boolean;
}

const canWrite = (role: string) => role === "user" || role === "admin" || role === "super_admin";
const canPublish = (role: string) => role === "admin" || role === "super_admin";

export function statusActions(status: ProductStatus, role: string): StatusAction[] {
  switch (status) {
    case PRODUCT_STATUS.DRAFT:
      return canWrite(role) ? [{ kind: "submit", label: "Gửi duyệt", primary: true }] : [];
    case PRODUCT_STATUS.PROPOSED:
      return canPublish(role)
        ? [
            { kind: "approve", label: "Duyệt và hiện", primary: true },
            { kind: "reject", label: "Trả về nháp", primary: false },
          ]
        : [];
    case PRODUCT_STATUS.PUBLISHED:
      return canPublish(role) ? [{ kind: "archive", label: "Ngừng bán", primary: false }] : [];
    case PRODUCT_STATUS.ARCHIVED:
      return canPublish(role) ? [{ kind: "unarchive", label: "Mở bán lại", primary: true }] : [];
    default:
      return [];
  }
}

/** Một câu cho nhân viên biết khách có đang thấy sản phẩm không. */
export function statusNote(status: ProductStatus): string {
  switch (status) {
    case PRODUCT_STATUS.DRAFT:
      return "Chưa hiện trên website. Điền xong thì gửi duyệt.";
    case PRODUCT_STATUS.PROPOSED:
      return "Đang chờ quản trị viên duyệt, chưa hiện trên website.";
    case PRODUCT_STATUS.PUBLISHED:
      return "Khách đang thấy sản phẩm này trên website.";
    case PRODUCT_STATUS.ARCHIVED:
      return "Không còn trong danh sách bán; đường dẫn vẫn mở cho ai đã lưu.";
    default:
      return "";
  }
}

interface LineLike {
  id: string;
  brandId: string;
  categoryId?: string | null;
  tierRank: number;
}

/** Dòng sản phẩm chọn được: của hãng đang chọn, khớp danh mục (hoặc dòng không gắn danh mục), bậc thấp trước. */
export function linesFor<T extends LineLike>(lines: T[], brandId: string, categoryId: string): T[] {
  if (!brandId) return [];
  return lines
    .filter((l) => l.brandId === brandId && (!categoryId || !l.categoryId || l.categoryId === categoryId))
    .sort((a, b) => a.tierRank - b.tierRank);
}
