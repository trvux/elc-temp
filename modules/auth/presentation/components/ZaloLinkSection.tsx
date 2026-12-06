"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@phosphor-icons/react";

import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Separator } from "@/shared/components/ui/separator";

import {
  canReceiveZaloAlerts,
  type ZaloLinkCode,
  type ZaloLinkStatus,
  type ZaloResult,
} from "../../domain/zalo";
import {
  checkZaloLinkAction,
  createZaloLinkCodeAction,
  getZaloLinkStatusAction,
  unlinkZaloAction,
} from "../zaloActions";

// Go answers with the bot's address, but it ends up in an href: only a zalo.me
// address becomes a link.
function safeBotUrl(url: string | null): string | null {
  return url && /^https:\/\/zalo\.me\/[A-Za-z0-9._]+$/.test(url) ? url : null;
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

type Busy = "code" | "check" | "unlink" | "retry" | null;

/**
 * "Nhận cảnh báo Zalo" on the account page. The code lives in this component's
 * state only: not in the URL, in storage, or in a log. `initialStatus` comes
 * from the server (GET /admin/zalo/me), so nothing is called before a click.
 * Go enforces who may use the routes; `role` only decides what is shown.
 */
export default function ZaloLinkSection({
  role,
  initialStatus,
}: {
  role: string;
  initialStatus: ZaloResult<ZaloLinkStatus>;
}) {
  const [status, setStatus] = useState<ZaloLinkStatus | null>(initialStatus.data);
  const [code, setCode] = useState<ZaloLinkCode | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(initialStatus.error);
  const [notice, setNotice] = useState<string | null>(null);
  // The code's last moment on this machine's clock: when it arrived plus what Go said it has left.
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // 503 means elc-go has no Zalo bot configured: nothing here can work.
  const [configured, setConfigured] = useState(initialStatus.status !== 503);

  const remaining = deadline === null ? null : deadline - now;
  const expired = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (deadline === null || deadline <= Date.now()) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= deadline) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (!canReceiveZaloAlerts(role)) return null;

  function fail(res: { error: string | null; status: number }) {
    setError(res.error);
    if (res.status === 503) setConfigured(false);
  }

  async function getCode() {
    setBusy("code");
    setError(null);
    setNotice(null);
    const res = await createZaloLinkCodeAction();
    setBusy(null);
    if (res.error !== null) return fail(res);
    const t = Date.now();
    setNow(t);
    setDeadline(t + res.data.expiresInMs);
    setCode(res.data);
  }

  async function check() {
    setBusy("check");
    setError(null);
    setNotice(null);
    const res = await checkZaloLinkAction();
    setBusy(null);
    if (res.error !== null) return fail(res);
    if (res.data.linked) {
      setStatus(res.data);
      setCode(null);
    } else {
      setNotice("Chưa thấy tin nhắn mang mã này. Hãy nhắn mã cho bot rồi bấm Kiểm tra lại.");
    }
  }

  async function retryStatus() {
    setBusy("retry");
    setError(null);
    const res = await getZaloLinkStatusAction();
    setBusy(null);
    if (res.error !== null) return fail(res);
    setStatus(res.data);
  }

  // Go has no route that removes only a waiting code: DELETE /admin/zalo/me removes the link too.
  // This page may be stale (another tab may have linked the admin), so look first and never
  // delete a link that is there.
  async function cancel() {
    setBusy("unlink");
    setError(null);
    setNotice(null);
    if (code) {
      const current = await getZaloLinkStatusAction();
      if (current.error !== null) {
        setBusy(null);
        return fail(current);
      }
      if (current.data.linked) {
        setBusy(null);
        setStatus(current.data);
        setCode(null);
        setNotice("Zalo của bạn đã được gắn từ trước, nên giữ nguyên liên kết.");
        return;
      }
    }
    const res = await unlinkZaloAction();
    setBusy(null);
    if (res.error !== null) return fail(res);
    setStatus({ linked: false, displayName: "" });
    setCode(null);
  }

  const botUrl = code ? safeBotUrl(code.botUrl) : null;
  const linked = status?.linked === true;

  return (
    <Card className="overflow-hidden border-border/40 shadow-sm rounded-2xl">
      <CardHeader className="bg-muted/30">
        <CardTitle className="type-heading">Nhận cảnh báo Zalo</CardTitle>
        <CardDescription className="type-body-sm">
          Gắn Zalo của bạn để nhận cảnh báo hệ thống qua bot.
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="space-y-4 p-6">
        {error && (
          <p role="alert" className="type-body-sm text-destructive">
            {error}
          </p>
        )}

        {!configured ? null : status === null ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="type-body-sm text-muted-foreground">
              Không biết Zalo của bạn đã gắn chưa.
            </p>
            <Button variant="outline" onClick={retryStatus} disabled={busy !== null}>
              {busy === "retry" ? "Đang thử lại..." : "Thử lại"}
            </Button>
          </div>
        ) : linked ? (
          <div className="space-y-3">
            {notice && <p className="type-body-sm text-muted-foreground">{notice}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body">
                Đã gắn với Zalo{status?.displayName ? `: ${status.displayName}` : ""}
              </p>
              <Button variant="destructive" onClick={cancel} disabled={busy !== null}>
                {busy === "unlink" ? "Đang huỷ..." : "Huỷ nhận cảnh báo"}
              </Button>
            </div>
          </div>
        ) : code ? (
          <div className="space-y-4">
            <ol className="type-body-sm list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>
                {botUrl ? (
                  <>
                    <a
                      href={botUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline underline-offset-4"
                    >
                      Mở bot Zalo
                    </a>{" "}
                    trên Zalo.
                  </>
                ) : (
                  "Mở bot Zalo của ELC."
                )}
              </li>
              <li>Nhắn đúng mã dưới đây cho bot.</li>
              <li>Quay lại đây và bấm Kiểm tra.</li>
            </ol>
            <p className="rounded-lg bg-muted px-4 py-3 text-center font-mono text-2xl tracking-wider select-all">
              {code.code}
            </p>
            <p className="type-body-sm text-muted-foreground">
              {expired ? "Mã đã hết hạn." : `Mã hết hạn sau ${formatRemaining(remaining ?? 0)}`}
            </p>
            {busy === "check" && (
              <p className="type-body-sm text-muted-foreground">
                Đang hỏi Zalo, có thể mất tới 15 giây.
              </p>
            )}
            {notice && <p className="type-body-sm text-muted-foreground">{notice}</p>}
            <div className="flex flex-wrap gap-2">
              {expired ? (
                <Button onClick={getCode} disabled={busy !== null}>
                  Lấy mã mới
                </Button>
              ) : null}
              <Button onClick={check} disabled={expired || busy !== null}>
                {busy === "check" ? (
                  <>
                    <Spinner className="size-4 animate-spin" /> Đang kiểm tra...
                  </>
                ) : (
                  "Kiểm tra"
                )}
              </Button>
              <Button variant="outline" onClick={cancel} disabled={busy !== null}>
                Huỷ
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="type-body-sm text-muted-foreground">Chưa gắn Zalo.</p>
            <Button onClick={getCode} disabled={busy !== null}>
              {busy === "code" ? "Đang lấy mã..." : "Lấy mã liên kết"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
