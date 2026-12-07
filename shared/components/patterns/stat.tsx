/** Một số liệu lớn kèm nhãn và ghi chú (vd. thay đổi so với kỳ trước). Số dùng font mono. */
export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-card p-6">
      <span className="truncate text-sm text-muted-foreground">{label}</span>
      <span className="font-mono text-3xl tabular-nums tracking-tight">{value}</span>
      {note && <span className="truncate text-xs text-muted-foreground">{note}</span>}
    </div>
  );
}
