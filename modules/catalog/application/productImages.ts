import type { ImageAsset } from "@/shared/lib/image-asset";

/** Tối đa ảnh trên một sản phẩm: đủ cho bộ ảnh đầy đủ, chặn tải nhầm cả thư mục. */
export const MAX_IMAGES = 20;
/** Ảnh gốc quá lớn thì trình duyệt xử lý chậm; ảnh được thu nhỏ trước khi gửi nên giới hạn thoáng. */
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

/** Đổi chỗ ảnh từ `from` sang `to`. Ra ngoài biên thì giữ nguyên. */
export function moveImage<T>(list: T[], from: number, to: number): T[] {
  if (
    from < 0 ||
    from >= list.length ||
    to < 0 ||
    to >= list.length ||
    from === to
  )
    return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Ảnh đầu danh sách là ảnh đại diện: đưa ảnh `index` lên đầu, các ảnh khác giữ thứ tự. */
export function makeCover<T>(list: T[], index: number): T[] {
  return moveImage(list, index, 0);
}

export function removeImage<T>(list: T[], index: number): T[] {
  if (index < 0 || index >= list.length) return list;
  return list.filter((_, i) => i !== index);
}

/** Mô tả ảnh (alt) khi đang gõ: giữ nguyên chữ (kể cả dấu cách cuối); chỉ toàn khoảng trắng thì bỏ trường. */
export function setImageAlt(
  list: ImageAsset[],
  index: number,
  alt: string,
): ImageAsset[] {
  if (index < 0 || index >= list.length) return list;
  const text = alt.trim();
  return list.map((it, i) => {
    if (i !== index) return it;
    const next = { ...it };
    if (text) next.alt = alt;
    else delete next.alt;
    return next;
  });
}

/** Thêm ảnh mới vào cuối; bỏ ảnh trùng url; cắt ở MAX_IMAGES và báo số ảnh bị bỏ do vượt giới hạn. */
export function addImages(
  current: ImageAsset[],
  incoming: ImageAsset[],
): { images: ImageAsset[]; dropped: number } {
  const seen = new Set(current.map((i) => i.url));
  const fresh = incoming.filter((i) => !seen.has(i.url) && seen.add(i.url));
  const room = Math.max(0, MAX_IMAGES - current.length);
  return {
    images: [...current, ...fresh.slice(0, room)],
    dropped: Math.max(0, fresh.length - room),
  };
}

/** Kiểm file trước khi xử lý: lỗi thì trả câu báo cho người dùng, hợp lệ thì null. */
export function checkImageFile(
  file: Pick<File, "name" | "type" | "size">,
): string | null {
  if (!file.type.startsWith("image/")) return `${file.name}: không phải ảnh`;
  if (file.size > MAX_SOURCE_BYTES)
    return `${file.name}: ảnh quá lớn (tối đa 25 MB)`;
  return null;
}

/** Làm sạch trước khi Lưu: cắt khoảng trắng đầu/cuối alt, bỏ alt rỗng. */
export function normalizeImages(list: ImageAsset[]): ImageAsset[] {
  return list.map((it) => {
    const next = { ...it };
    const text = it.alt?.trim();
    if (text) next.alt = text;
    else delete next.alt;
    return next;
  });
}
