import { actorLabel, describeChange, type RedirectChange } from "../../domain/release";

export const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
};

/** Các thay đổi (xem trước, phiên bản, lịch sử một đường dẫn): đường dẫn, việc đã làm, ai, khi nào. */
export function ChangeList({
  changes,
  showActor = true,
}: {
  changes: RedirectChange[];
  showActor?: boolean;
}) {
  if (changes.length === 0) return <p className="text-sm text-muted-foreground">Không có thay đổi.</p>;
  return (
    <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto">
      {changes.map((c) => (
        <li key={c.seq} className="flex flex-col gap-0.5 text-sm">
          <span className="font-mono text-xs break-all">{c.fromPath}</span>
          <span className="break-all">{describeChange(c.before, c.after)}</span>
          {showActor && (
            <span className="text-muted-foreground">
              {actorLabel(c.actor, c.actorName)} · {when(c.changedAt)}
              {c.versionId !== null && ` · bản ${c.versionId}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
