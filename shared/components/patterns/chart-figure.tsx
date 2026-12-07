/**
 * Khung ngữ nghĩa cho biểu đồ: `<figure>` có tên, mô tả bằng chữ và bảng số liệu ẩn
 * (sr-only) để trình đọc màn hình và AI đọc được số, không chỉ hình SVG.
 */
export function ChartFigure({
  label,
  summary,
  columns,
  rows,
  children,
}: {
  label: string;
  summary: string;
  columns: string[];
  rows: (string | number)[][];
  children: React.ReactNode;
}) {
  return (
    <figure aria-label={label} className="m-0 flex flex-col gap-3">
      <div aria-hidden="true">{children}</div>
      <figcaption className="sr-only">{summary}</figcaption>
      {/* sr-only không thu nhỏ được <table> (bảng tự giãn theo số dòng), nên bọc trong div để ẩn mà không kéo dài trang. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) =>
                  j === 0 ? (
                    <th key={j} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={j}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
