/**
 * Logic thuần cho thông số sản phẩm (attribute values). Định nghĩa thuộc tính gắn với danh mục
 * (hoặc chung khi categoryIds rỗng). Go từ chối giá trị của thuộc tính không áp dụng cho danh mục
 * và từ chối thiếu thuộc tính bắt buộc, nên giao diện phải lọc, nhắc và bỏ giá trị thừa trước khi Lưu.
 */

export type AttrDataType =
  "number" | "text" | "boolean" | "select" | "multiselect";

export type AttrDef = {
  id: string;
  categoryIds: string[];
  code: string;
  name: string;
  groupLabel?: string | null;
  dataType: AttrDataType;
  unit?: string | null;
  options: string[];
  orderIndex: number;
  isRequired: boolean;
};

export type AttrValue = {
  attributeDefinitionId: string;
  valueText?: string | null;
  valueNumber?: number | null;
  valueBoolean?: boolean | null;
  valueOptions?: string[] | null;
};

export const COMMON_GROUP = "Chung";

export function applicableDefinitions<T extends AttrDef>(
  defs: T[],
  categoryId: string,
): T[] {
  return defs
    .filter(
      (d) =>
        d.categoryIds.length === 0 ||
        (categoryId !== "" && d.categoryIds.includes(categoryId)),
    )
    .sort(
      (a, b) =>
        a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, "vi"),
    );
}

/** Nhóm theo groupLabel, giữ thứ tự xuất hiện; không có nhãn thì vào "Chung" và đứng đầu. */
export function groupDefinitions<T extends AttrDef>(
  defs: T[],
): { label: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const d of defs) {
    const label = d.groupLabel?.trim() || COMMON_GROUP;
    map.set(label, [...(map.get(label) ?? []), d]);
  }
  const groups = [...map.entries()].map(([label, items]) => ({ label, items }));
  return [
    ...groups.filter((g) => g.label === COMMON_GROUP),
    ...groups.filter((g) => g.label !== COMMON_GROUP),
  ];
}

const find = (values: AttrValue[], id: string) =>
  values.find((v) => v.attributeDefinitionId === id);

/** Giá trị đang lưu của một thuộc tính, ở dạng chuỗi cho ô nhập ("" khi chưa có). */
export function valueToRaw(def: AttrDef, values: AttrValue[]): string {
  const v = find(values, def.id);
  if (!v) return "";
  if (def.dataType === "number")
    return v.valueNumber == null ? "" : String(v.valueNumber);
  if (def.dataType === "boolean")
    return v.valueBoolean == null ? "" : String(v.valueBoolean);
  return v.valueText ?? "";
}

/** Ghi một giá trị; rỗng hoặc không hợp lệ thì bỏ thuộc tính khỏi danh sách (Go coi thiếu = chưa nhập). */
export function setAttributeValue(
  values: AttrValue[],
  def: AttrDef,
  raw: string | string[],
): AttrValue[] {
  const rest = values.filter((v) => v.attributeDefinitionId !== def.id);
  const id = def.id;
  let next: AttrValue | null = null;

  if (def.dataType === "multiselect") {
    const list = Array.isArray(raw) ? raw : [];
    if (list.length > 0)
      next = { attributeDefinitionId: id, valueOptions: list };
  } else {
    const s = Array.isArray(raw) ? "" : raw;
    if (def.dataType === "number") {
      const n = s.trim() === "" ? NaN : Number(s);
      if (Number.isFinite(n))
        next = { attributeDefinitionId: id, valueNumber: n };
    } else if (def.dataType === "boolean") {
      if (s === "true" || s === "false")
        next = { attributeDefinitionId: id, valueBoolean: s === "true" };
    } else if (s.trim() !== "") {
      next = { attributeDefinitionId: id, valueText: s };
    }
  }

  if (!next) return rest;
  const at = values.findIndex((v) => v.attributeDefinitionId === def.id);
  if (at === -1) return [...rest, next];
  const out = [...rest];
  out.splice(at, 0, next);
  return out;
}

/** Lỗi theo id thuộc tính: thiếu thuộc tính bắt buộc, hoặc giá trị chọn không còn trong danh sách. */
export function attributeIssues(
  defs: AttrDef[],
  categoryId: string,
  values: AttrValue[],
): Record<string, string> {
  const issues: Record<string, string> = {};
  for (const d of applicableDefinitions(defs, categoryId)) {
    const v = find(values, d.id);
    if (!v) {
      if (d.isRequired)
        issues[d.id] = `${d.name} là thông số bắt buộc của danh mục này`;
      continue;
    }
    if (
      d.dataType === "select" &&
      v.valueText &&
      d.options.length > 0 &&
      !d.options.includes(v.valueText)
    ) {
      issues[d.id] =
        `${d.name}: "${v.valueText}" không còn trong danh sách chọn`;
    }
  }
  return issues;
}

export function pruneAttributeValues(
  defs: AttrDef[],
  categoryId: string,
  values: AttrValue[],
): AttrValue[] {
  const ok = new Set(applicableDefinitions(defs, categoryId).map((d) => d.id));
  return values.filter((v) => ok.has(v.attributeDefinitionId));
}

export function staleValueCount(
  defs: AttrDef[],
  categoryId: string,
  values: AttrValue[],
): number {
  return values.length - pruneAttributeValues(defs, categoryId, values).length;
}
