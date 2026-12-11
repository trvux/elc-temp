type Span = { top: number; bottom: number };

/**
 * Cần cuộn vùng `container` thêm bao nhiêu px (dương = xuống) để `target` nằm trọn trong vùng
 * thấy, chừa lề `pad`. Ô cao hơn vùng thấy thì ưu tiên thấy đầu ô. Đã thấy trọn thì 0.
 */
export function revealOffset(container: Span, target: Span, pad: number): number {
  const top = container.top + pad;
  const bottom = container.bottom - pad;
  if (target.top < top || target.bottom - target.top > bottom - top) return target.top - top;
  if (target.bottom > bottom) return target.bottom - bottom;
  return 0;
}
