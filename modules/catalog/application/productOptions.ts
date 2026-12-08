/**
 * Logic thuần cho tuỳ chọn (màu, điện áp…) và tổ hợp của biến thể trên trang sửa sản phẩm.
 * Go ghi tuỳ chọn nguyên bộ, mỗi lựa chọn của biến thể phải khớp tên tuỳ chọn và giá trị đang có
 * (nếu không là lỗi 400), nên đổi tên hay xoá ở đây phải kéo theo các lựa chọn của biến thể.
 */

export type OptionInput = { name: string; values: string[] };
export type Selection = { optionName: string; value: string };
export type OptionIssue = { option: number; value?: number; message: string };
export type ComboIssue = { index: number; message: string };

type WithSelections = { optionSelections: Selection[] };

const key = (s: string) => s.trim().toLowerCase();

/** Lỗi của chính bảng tuỳ chọn: tên trống/trùng, thiếu giá trị, giá trị trống/trùng. */
export function optionIssues(options: OptionInput[]): OptionIssue[] {
  const issues: OptionIssue[] = [];
  const seenNames = new Map<string, number>();

  options.forEach((option, i) => {
    const name = key(option.name);
    if (!name) {
      issues.push({ option: i, message: "Tên tuỳ chọn không được để trống" });
    } else {
      const first = seenNames.get(name);
      if (first === undefined) seenNames.set(name, i);
      else issues.push({ option: i, message: `Tên tuỳ chọn trùng với tuỳ chọn ${first + 1}` });
    }

    if (option.values.length === 0) {
      issues.push({ option: i, message: "Cần ít nhất 1 giá trị" });
      return;
    }
    const seenValues = new Map<string, number>();
    option.values.forEach((value, j) => {
      const k = key(value);
      if (!k) return void issues.push({ option: i, value: j, message: "Giá trị không được để trống" });
      const first = seenValues.get(k);
      if (first === undefined) seenValues.set(k, j);
      else issues.push({ option: i, value: j, message: `Giá trị trùng với giá trị ${first + 1}` });
    });
  });

  return issues;
}

const mapSelections = <T extends WithSelections>(variants: T[], fn: (s: Selection) => Selection | null): T[] =>
  variants.map((v) => ({
    ...v,
    optionSelections: v.optionSelections.map(fn).filter((s): s is Selection => s !== null),
  }));

export function renameOptionInSelections<T extends WithSelections>(variants: T[], from: string, to: string): T[] {
  return mapSelections(variants, (s) => (s.optionName === from ? { ...s, optionName: to } : s));
}

export function renameValueInSelections<T extends WithSelections>(
  variants: T[],
  optionName: string,
  from: string,
  to: string,
): T[] {
  return mapSelections(variants, (s) => (s.optionName === optionName && s.value === from ? { ...s, value: to } : s));
}

export function stripOptionFromSelections<T extends WithSelections>(variants: T[], optionName: string): T[] {
  return mapSelections(variants, (s) => (s.optionName === optionName ? null : s));
}

/** Vị trí các biến thể đang chọn giá trị này (để chặn xoá giá trị đang dùng). */
export function variantsUsingValue(variants: WithSelections[], optionName: string, value: string): number[] {
  return variants.flatMap((v, i) =>
    v.optionSelections.some((s) => s.optionName === optionName && s.value === value) ? [i] : [],
  );
}

/** Mỗi biến thể phải chọn đúng một giá trị còn tồn tại cho từng tuỳ chọn, và không hai biến thể cùng tổ hợp. */
export function comboIssues(options: OptionInput[], variants: WithSelections[]): ComboIssue[] {
  if (options.length === 0) return [];
  const issues: ComboIssue[] = [];
  const seen = new Map<string, number>();

  variants.forEach((variant, index) => {
    const picked: string[] = [];
    let complete = true;
    for (const option of options) {
      const s = variant.optionSelections.find((x) => x.optionName === option.name);
      if (!s || s.value === "") {
        issues.push({ index, message: `Chọn ${option.name}` });
        complete = false;
        break;
      }
      if (!option.values.includes(s.value)) {
        issues.push({ index, message: `Giá trị "${s.value}" không còn trong ${option.name}` });
        complete = false;
        break;
      }
      picked.push(s.value);
    }
    if (!complete) return;
    const combo = picked.join("\u0000");
    const first = seen.get(combo);
    if (first === undefined) seen.set(combo, index);
    else issues.push({ index, message: `Tổ hợp trùng với biến thể ${first + 1}` });
  });

  return issues;
}

/** Tổ hợp (tích các giá trị) chưa có biến thể nào, theo thứ tự tuỳ chọn. Tuỳ chọn chưa đủ thì không gợi ý. */
export function missingCombos(options: OptionInput[], variants: WithSelections[]): Selection[][] {
  if (options.length === 0) return [];
  if (options.some((o) => !o.name.trim() || o.values.length === 0 || o.values.some((x) => !x.trim()))) return [];

  const used = new Set<string>();
  for (const variant of variants) {
    const picked = options.map((o) => variant.optionSelections.find((s) => s.optionName === o.name)?.value);
    if (picked.every((p): p is string => typeof p === "string")) used.add(picked.join("\u0000"));
  }

  let combos: Selection[][] = [[]];
  for (const option of options) {
    combos = combos.flatMap((c) => option.values.map((value) => [...c, { optionName: option.name, value }]));
  }
  return combos.filter((c) => !used.has(c.map((s) => s.value).join("\u0000")));
}
