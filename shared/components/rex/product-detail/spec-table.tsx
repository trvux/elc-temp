import { MonoLabel } from "@/shared/components/rex/patterns/mono-label";

export type SpecGroup = { label: string | null; rows: { id: string; name: string; value: string }[] };

/**
 * Bảng thông số có nhóm (IA chi-tiet-san-pham mục 5.4). `<table>` có caption và `<th scope>`.
 * Cột nhãn 2 phần, cột giá trị 3 phần (cố định, không theo nội dung); cả hai xuống dòng được, giá trị căn phải.
 */
export function SpecTable({ caption, groups }: { caption: string; groups: SpecGroup[] }) {
  return (
    <table className="w-full table-fixed border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className="w-2/5" />
        <col className="w-3/5" />
      </colgroup>
      {groups.map((group) => (
        <tbody key={group.label ?? "chung"}>
          {group.label && (
            <tr>
              <th scope="colgroup" colSpan={2} className="pt-6 pb-1 text-left font-normal first:pt-0">
                <MonoLabel as="span">{group.label}</MonoLabel>
              </th>
            </tr>
          )}
          {group.rows.map((row) => (
            <tr key={row.id} className="border-t border-border first:border-t-0">
              <th scope="row" className="py-3 pr-4 text-left align-top font-normal wrap-anywhere text-muted-foreground">
                {row.name}
              </th>
              <td className="py-3 text-right align-top font-mono wrap-anywhere">{row.value}</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
