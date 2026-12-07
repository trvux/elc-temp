/** Danh sách thanh ngang một màu (ink), thay biểu đồ cột: đọc nhanh, không cần thư viện. */
export function BarList({ items }: { items: { name: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <span className="truncate text-sm">{item.name}</span>
          <span className="font-mono text-sm tabular-nums">{item.count}</span>
          <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(item.count / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
