/** Cắt ở giữa: tên sản phẩm giống nhau phần đầu, khác nhau ở mã model cuối tên. */
export function shortenLabel(name: string, max: number): string {
  if (name.length <= max) return name;
  const words = name.replace(/(\s*\([^()]*\))+$/, "").split(" ");
  let tail = words.pop() ?? "";
  // Giữ trọn các từ cuối trong khoảng 2/3 nhãn.
  while (words.length && tail.length + words[words.length - 1].length < (max * 2) / 3) {
    tail = `${words.pop()} ${tail}`;
  }
  tail = tail.slice(-Math.floor((max * 2) / 3));
  return `${name.slice(0, max - tail.length - 1).trimEnd()}…${tail}`;
}
