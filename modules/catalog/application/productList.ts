import { PRODUCT_STATUS, type ProductStatus } from "../domain/constants";
import type { ProductFilter, ProductWithRelations } from "../domain/types";

/** Trang Sản phẩm (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL, lọc và chia trang ở Go. */
export const PAGE_SIZE = 20;

/** Tên tham số tiếng Việt trên URL cho từng trạng thái (giữ link đọc được khi gửi nhau). */
const STATUS_PARAM: Record<ProductStatus, string> = {
  [PRODUCT_STATUS.DRAFT]: "nhap",
  [PRODUCT_STATUS.PROPOSED]: "cho-duyet",
  [PRODUCT_STATUS.PUBLISHED]: "dang-hien",
  [PRODUCT_STATUS.ARCHIVED]: "ngung-ban",
};

export const STATUS_ORDER: ProductStatus[] = [
  PRODUCT_STATUS.PUBLISHED,
  PRODUCT_STATUS.PROPOSED,
  PRODUCT_STATUS.DRAFT,
  PRODUCT_STATUS.ARCHIVED,
];

export interface ProductListParams {
  status: ProductStatus | null;
  /** id danh mục. */
  category: string | null;
  /** id thương hiệu. */
  brand: string | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOrNull = (v: string) => (UUID.test(v) ? v : null);

export function parseProductListParams(raw: RawParams): ProductListParams {
  const status = one(raw["trang-thai"]);
  const page = Number(one(raw.trang));
  return {
    status: STATUS_ORDER.find((s) => STATUS_PARAM[s] === status) ?? null,
    category: uuidOrNull(one(raw["danh-muc"]).trim()),
    brand: uuidOrNull(one(raw.hang).trim()),
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1, trừ khi `patch` nói rõ `page`. */
export function productListHref(
  current: ProductListParams,
  patch: Partial<ProductListParams> = {},
): string {
  const filterChanged = (["status", "category", "brand", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next: ProductListParams = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.status) sp.set("trang-thai", STATUS_PARAM[next.status]);
  if (next.category) sp.set("danh-muc", next.category);
  if (next.brand) sp.set("hang", next.brand);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

/** Bộ lọc gửi Go. Mới tạo lên trước: nhân viên thường tìm máy vừa thêm. */
export function toProductFilter(params: ProductListParams): ProductFilter {
  const filter: ProductFilter = {
    limit: PAGE_SIZE,
    offset: (params.page - 1) * PAGE_SIZE,
    sortBy: "newest",
  };
  if (params.status) filter.status = params.status;
  if (params.category) filter.categoryId = params.category;
  if (params.brand) filter.brandId = params.brand;
  if (params.q) filter.search = params.q;
  return filter;
}

const money = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
/** Làm tròn nghìn như trang công khai (`formatPrice`). */
const round = (n: number) => money.format(Math.round(n / 1000) * 1000);

/** Giá trên bảng: một giá, hoặc khoảng khi các biến thể khác giá; chưa có giá thì "Liên hệ". */
export function priceLabel(p: ProductWithRelations): string {
  const min = p.priceMin ?? p.displayPrice ?? 0;
  const max = p.priceMax ?? min;
  if (!min || min <= 0) return "Liên hệ";
  if (max > min) return `${round(min)} – ${round(max)} ₫`;
  return `${round(min)} ₫`;
}

/** Ảnh nhỏ: bản cắt vuông nếu có, không thì ảnh gốc đầu tiên. */
export function thumbOf(p: ProductWithRelations): string {
  const img = p.images[0];
  return img?.cropVariants?.["1:1"] ?? img?.url ?? "";
}
