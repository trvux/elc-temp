import { redirect } from "next/navigation";
import { connection } from "next/server";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import type { Row } from "@/shared/lib/routing/explain";
import { canSeeRouting, routingOverview } from "@/shared/lib/routing/overview";
import { ensureRoutingClient, statics } from "@/shared/lib/routing/start";
import { routingStats } from "@/shared/lib/routing/stats";

// Router state of this process (elc-temp#67). Counts live in memory: a restart sets them to zero.

const LIST_LABEL: Record<Row["list"], string> = { live: "live", redirect: "redirect", gone: "gone" };
const SHOWN = 50;

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "chưa có";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate font-medium">{value}</dd>
    </div>
  );
}

function Rows({ rows, empty }: { rows: Row[]; empty: string }) {
  if (!rows.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {rows.slice(0, SHOWN).map((row) => (
        <li key={`${row.list}:${row.key}`} className="flex min-w-0 items-center gap-2">
          <Badge variant="outline">{LIST_LABEL[row.list]}</Badge>
          <code className="truncate">{row.key}</code>
        </li>
      ))}
      {rows.length > SHOWN && <li className="text-muted-foreground">và {rows.length - SHOWN} dòng nữa</li>}
    </ul>
  );
}

export default async function RoutingPage({ searchParams }: { searchParams: Promise<{ kiem?: string | string[] }> }) {
  await connection();
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");
  if (!canSeeRouting(user.role)) redirect("/admin");

  const { kiem } = await searchParams;
  const input = typeof kiem === "string" ? kiem : null;
  const mode = process.env.ROUTING || "on";
  const client = mode === "off" ? null : ensureRoutingClient();
  const view = routingOverview({
    mode,
    table: client?.table() ?? null,
    statics: statics(),
    status: client?.status() ?? null,
    stats: routingStats(),
    check: input,
  });
  const { stats } = view;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="type-title">Định tuyến</h1>
        <p className="text-muted-foreground">
          Router của Next trong tiến trình này: bảng đang chạy, số đếm từ lần khởi động, và kiểm một đường dẫn.
        </p>
      </header>

      {view.problem && (
        <p role="status" className="rounded-lg bg-destructive/10 p-3 text-destructive">
          {view.problem}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Kiểm một đường dẫn</CardTitle>
          <CardDescription>
            Gọi đúng hàm quyết định của Proxy trên bảng đang chạy.
            {mode !== "enforce" && " Chế độ chỉ ghi log: đây là việc router sẽ làm khi bật enforce; hiện nginx vẫn trả lời 308 và 410."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form method="get" className="flex min-w-0 flex-wrap gap-2">
            <label htmlFor="kiem" className="sr-only">
              Đường dẫn
            </label>
            <Input
              id="kiem"
              name="kiem"
              defaultValue={input ?? ""}
              placeholder="/duong-dan hoặc https://dienmayelc.com.vn/duong-dan"
              className="min-w-0 flex-1"
            />
            <Button type="submit">Kiểm</Button>
          </form>
          {view.check && "error" in view.check && <p className="text-destructive">{view.check.error}</p>}
          {view.check && "result" in view.check && (
            <dl className="grid gap-3 sm:grid-cols-3">
              <Fact
                label="Kết quả"
                value={
                  view.check.result.skipped
                    ? "Proxy không chạy"
                    : view.check.result.verdict.decision === "pass"
                      ? `cho đi tiếp (${view.check.result.verdict.reason})`
                      : view.check.result.verdict.decision
                }
              />
              <Fact label="Dòng" value={view.check.result.row ? `${view.check.result.row.list} ${view.check.result.row.key}` : "không có"} />
              <Fact label="Phiên bản bảng" value={view.check.result.version} />
              <div className="sm:col-span-3">
                <Fact label="Lý do" value={<span className="whitespace-normal">{view.check.result.reason}</span>} />
              </div>
            </dl>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bảng đang chạy</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 sm:grid-cols-3">
            <Fact label="Chế độ" value={mode === "enforce" ? "enforce (router trả lời)" : `${mode} (chỉ ghi log)`} />
            <Fact label="Phiên bản" value={view.version ?? "chưa có"} />
            <Fact label="Nạp lúc" value={`${time(view.loadedAt)}${view.from === "disk" ? " (từ bản lưu đĩa)" : ""}`} />
            <Fact label="Live" value={view.counts?.live ?? "-"} />
            <Fact label="Redirect" value={view.counts?.redirect ?? "-"} />
            <Fact label="Gone" value={view.counts?.gone ?? "-"} />
            <div className="sm:col-span-3">
              <Fact
                label="Lần từ chối gần nhất"
                value={view.rejection ? `${time(view.rejection.at)}: ${view.rejection.error}` : "không có"}
              />
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Số đếm</CardTitle>
          <CardDescription>Đếm từ {time(stats.since)} (request đầu tiên sau khi khởi động). Khởi động lại thì về 0.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid gap-3 sm:grid-cols-5">
            <Fact label="308" value={stats.redirects} />
            <Fact label="410" value={stats.gone} />
            <Fact label="404 dò quét" value={stats.probes} />
            <Fact label="Trang tĩnh thắng" value={stats.staticWins} />
            <Fact label="Dòng matcher không chạm" value={view.unreached.length} />
          </dl>
          <section className="flex flex-col gap-2">
            <h2 className="font-medium">20 đường dẫn 410 nhiều nhất trong 24 giờ</h2>
            {stats.topGone.length ? (
              <ol className="flex flex-col gap-1">
                {stats.topGone.map(({ path, count }) => (
                  <li key={path} className="flex min-w-0 items-center gap-2">
                    <span className="w-12 shrink-0 text-right tabular-nums">{count}</span>
                    <code className="truncate">{path}</code>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-muted-foreground">Chưa có 410 nào trong 24 giờ.</p>
            )}
          </section>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dòng không bao giờ được dùng</CardTitle>
          <CardDescription>Sửa trong admin của nội dung đó, hoặc đổi đường dẫn.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <h2 className="font-medium">Bị route tĩnh che ({view.hidden.length})</h2>
            <Rows rows={view.hidden} empty="Không có dòng nào bị che." />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="font-medium">Matcher của Proxy bỏ qua ({view.unreached.length})</h2>
            <Rows rows={view.unreached} empty="Không có." />
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
