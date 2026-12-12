import { AlertTriangleIcon } from "lucide-react";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/rex/ui/alert";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button } from "@/shared/components/rex/ui/button";
import { Field, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import type { Row } from "@/shared/lib/routing/explain";
import type { RoutingOverview } from "@/shared/lib/routing/overview";

// Trang Định tuyến giao diện mới (elc-temp#237). Chỉ vẽ: dữ liệu do page.tsx tính, cùng bản với trang cũ.

const SHOWN = 50;

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "chưa có";

/** Một cặp nhãn – giá trị; giá trị dài xuống dòng, mã kỹ thuật dùng chữ mono. */
function Fact({ label, hint, value, mono }: { label: string; hint?: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono text-sm break-all" : "text-sm break-words"}>{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function Rows({ rows, empty }: { rows: Row[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.slice(0, SHOWN).map((row) => (
        <li key={`${row.list}:${row.key}`} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Badge variant="outline" className="font-mono font-normal">
            {row.list}
          </Badge>
          <code className="min-w-0 font-mono text-xs break-all">{row.key}</code>
        </li>
      ))}
      {rows.length > SHOWN && <li className="text-sm text-muted-foreground">và {rows.length - SHOWN} dòng nữa</li>}
    </ul>
  );
}

export function RoutingRex({ mode, input, view }: { mode: string; input: string | null; view: RoutingOverview }) {
  const { stats } = view;
  const verdict =
    view.check && "result" in view.check
      ? view.check.result.skipped
        ? "Proxy không chạy"
        : view.check.result.verdict.decision === "pass"
          ? `cho đi tiếp (${view.check.result.verdict.reason})`
          : view.check.result.verdict.decision
      : null;

  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Định tuyến</h1>
        <p className="text-sm text-muted-foreground">
          Router của Next trong tiến trình này: bảng đang chạy, số đếm từ lần khởi động, và kiểm một đường dẫn.
        </p>
      </div>

      <div className="@container flex min-w-0 flex-col gap-1.5">
        {view.problem && (
          <Alert variant="destructive">
            <AlertTriangleIcon aria-hidden />
            <AlertTitle>Router không quyết được</AlertTitle>
            <AlertDescription>{view.problem}</AlertDescription>
          </Alert>
        )}

        <Pane
          title="Kiểm một đường dẫn"
          description={
            <>
              Gọi đúng hàm quyết định của Proxy trên bảng đang chạy.
              {mode !== "enforce" &&
                " Chế độ chỉ ghi log: đây là việc router sẽ làm khi bật enforce; hiện nginx vẫn trả lời 308 và 410."}
            </>
          }
        >
          <form method="get" role="search" className="flex min-w-0 flex-col gap-2 @xl:flex-row @xl:items-end">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="kiem" className="sr-only">
                Đường dẫn
              </FieldLabel>
              <Input
                id="kiem"
                name="kiem"
                defaultValue={input ?? ""}
                placeholder="/duong-dan hoặc https://dienmayelc.com.vn/duong-dan"
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
            <Button type="submit">Kiểm</Button>
          </form>
          {view.check && "error" in view.check && (
            <p role="status" className="text-sm text-destructive">
              {view.check.error}
            </p>
          )}
          {view.check && "result" in view.check && (
            <dl className="grid gap-4 @xl:grid-cols-3">
              <Fact label="Kết quả" value={verdict} />
              <Fact
                label="Dòng"
                value={view.check.result.row ? `${view.check.result.row.list} ${view.check.result.row.key}` : "không có"}
                mono={!!view.check.result.row}
              />
              <Fact label="Phiên bản bảng" value={view.check.result.version} mono />
              <div className="@xl:col-span-3">
                <Fact label="Lý do" value={view.check.result.reason} />
              </div>
            </dl>
          )}
        </Pane>

        <Pane title="Bảng đang chạy">
          <dl className="grid gap-4 @xl:grid-cols-3">
            <Fact
              label="Chế độ"
              value={mode === "enforce" ? "enforce (router trả lời)" : `${mode} (chỉ ghi log)`}
              hint="enforce: router trả lời 308/410. Ghi log: chỉ ghi lại, nginx vẫn trả lời."
            />
            <Fact label="Phiên bản" value={view.version ?? "chưa có"} mono={!!view.version} />
            <Fact label="Nạp lúc" value={`${time(view.loadedAt)}${view.from === "disk" ? " (từ bản lưu đĩa)" : ""}`} />
            <Fact label="Live" value={view.counts?.live ?? "-"} hint="đường dẫn đang có nội dung" />
            <Fact label="Redirect" value={view.counts?.redirect ?? "-"} hint="chuyển sang đường dẫn khác" />
            <Fact label="Gone" value={view.counts?.gone ?? "-"} hint="đã gỡ, trả 410" />
            <div className="@xl:col-span-3">
              <Fact
                label="Lần từ chối gần nhất"
                value={view.rejection ? `${time(view.rejection.at)}: ${view.rejection.error}` : "không có"}
              />
            </div>
          </dl>
        </Pane>

        <Pane
          title="Số đếm"
          description={`Đếm từ ${time(stats.since)} (request đầu tiên sau khi khởi động). Khởi động lại thì về 0.`}
        >
          <dl className="grid grid-cols-2 gap-4 @xl:grid-cols-5">
            <Fact label="308" value={stats.redirects} />
            <Fact label="410" value={stats.gone} />
            <Fact label="404 dò quét" value={stats.probes} />
            <Fact label="Trang tĩnh thắng" value={stats.staticWins} />
            <Fact label="Dòng matcher không chạm" value={view.unreached.length} />
          </dl>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">20 đường dẫn 410 nhiều nhất trong 24 giờ</h3>
            {stats.topGone.length ? (
              <ol className="flex flex-col gap-1.5">
                {stats.topGone.map(({ path, count }) => (
                  <li key={path} className="flex min-w-0 items-baseline gap-3">
                    <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums">{count}</span>
                    <code className="min-w-0 font-mono text-xs break-all">{path}</code>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">Chưa có 410 nào trong 24 giờ.</p>
            )}
          </section>
        </Pane>

        <Pane title="Dòng không bao giờ được dùng" description="Sửa trong admin của nội dung đó, hoặc đổi đường dẫn.">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Bị route tĩnh che ({view.hidden.length})</h3>
            <Rows rows={view.hidden} empty="Không có dòng nào bị che." />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Matcher của Proxy bỏ qua ({view.unreached.length})</h3>
            <Rows rows={view.unreached} empty="Không có." />
          </section>
        </Pane>
      </div>
    </>
  );
}
