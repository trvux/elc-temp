"use client";

import { useEffect, useRef, useState } from "react";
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
  canLinkZalo,
  receivesSystemAlerts,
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

type Busy = "code" | "unlink" | "retry" | null;

// Zalo hands the bot a message only while a check is waiting on it (Go keeps one open for about
// 25 s), and keeps nothing for later. So once the code is shown the page keeps a check open
// until the link is made: the admin only sends the code.
/** A round shorter than this (Go answered at once) waits the rest, so the loop cannot spin. */
export const MIN_ROUND_MS = 2_000;
/** Hidden this long, the page stops starting new rounds until it is seen again. A short hide is
 * normal: on a phone the admin is in the Zalo app, and that is exactly when to keep waiting. */
export const HIDDEN_PAUSE_MS = 2 * 60_000;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * "Nhận thông báo Zalo" on the account page. The code lives in this component's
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
  // True while the wait loop runs. Not part of busy: Huỷ must stay clickable while waiting.
  const [waiting, setWaiting] = useState(false);
  // Each loop has a number; bumping it stops the loop that has it (Huỷ, unmount, a new loop).
  const loop = useRef(0);
  const deadlineRef = useRef<number | null>(null);
  const hiddenSince = useRef<number | null>(null);
  const pausedHidden = useRef(false);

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

  // Stop the loop when the page goes away.
  useEffect(() => () => void loop.current++, []);

  // Remember since when the tab is hidden; when it is seen again after a long hide, wait again.
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince.current ??= Date.now();
        return;
      }
      hiddenSince.current = null;
      if (pausedHidden.current) {
        pausedHidden.current = false;
        void waitForMessage();
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
    // waitForMessage only reads refs and calls setters, so the first one is as good as any.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!canLinkZalo(role)) return null;

  function fail(res: { error: string | null; status: number }) {
    setError(res.error);
    if (res.status === 503) setConfigured(false);
  }

  function stopWaiting() {
    loop.current++;
    pausedHidden.current = false;
    setWaiting(false);
  }

  // Keeps one check open after another until the admin is linked, the code expires, Huỷ is
  // pressed, or a check fails (then "Chờ lại" starts it again).
  async function waitForMessage() {
    const id = ++loop.current;
    pausedHidden.current = false;
    setWaiting(true);
    setError(null);
    setNotice(null);
    try {
      while (loop.current === id) {
        const end = deadlineRef.current;
        if (end === null || Date.now() >= end) return;
        if (hiddenSince.current !== null && Date.now() - hiddenSince.current >= HIDDEN_PAUSE_MS) {
          pausedHidden.current = true;
          return;
        }
        const started = Date.now();
        let res: Awaited<ReturnType<typeof checkZaloLinkAction>>;
        try {
          res = await checkZaloLinkAction();
        } catch {
          // The call itself failed (network cut, a deploy changed the action, a proxy dropped it).
          if (loop.current !== id) return;
          return fail({ error: "Không kết nối được máy chủ, bấm Chờ lại.", status: 0 });
        }
        if (loop.current !== id) return;
        if (res.error !== null) return fail(res);
        if (res.data.linked) {
          setStatus(res.data);
          setCode(null);
          deadlineRef.current = null;
          return;
        }
        const rest = MIN_ROUND_MS - (Date.now() - started);
        if (rest > 0) await sleep(rest);
      }
    } finally {
      if (loop.current === id) setWaiting(false);
    }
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
    deadlineRef.current = t + res.data.expiresInMs;
    setCode(res.data);
    void waitForMessage();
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
  // Next sends a page's server actions one at a time, so these calls start only when the check
  // in flight ends (up to about 30 s); the loop stops at once, and its answer is ignored.
  async function cancel() {
    stopWaiting();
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
        <CardTitle className="type-heading">Nhận thông báo Zalo</CardTitle>
        <CardDescription className="type-body-sm">
          {receivesSystemAlerts(role)
            ? "Gắn Zalo của bạn để nhận tin khách mới và cảnh báo hệ thống qua bot."
            : "Gắn Zalo của bạn để nhận tin khách mới qua bot."}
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
                {busy === "unlink" ? "Đang huỷ..." : "Huỷ nhận thông báo"}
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
              <li>Bấm Follow rồi nhắn đúng mã dưới đây cho bot. Trang này tự nhận ra, không cần bấm gì thêm.</li>
            </ol>
            <p className="rounded-lg bg-muted px-4 py-3 text-center font-mono text-2xl tracking-wider select-all">
              {code.code}
            </p>
            <p className="type-body-sm text-muted-foreground">
              {expired ? "Mã đã hết hạn." : `Mã hết hạn sau ${formatRemaining(remaining ?? 0)}`}
            </p>
            {waiting && !expired && (
              <p className="type-body-sm flex items-center gap-2 text-muted-foreground">
                <Spinner className="size-4 animate-spin" /> Đang chờ tin nhắn. Nhắn mã cho bot ngay
                bây giờ. Nhắn rồi mà sau nửa phút chưa thấy gắn, hãy nhắn lại mã.
              </p>
            )}
            {notice && <p className="type-body-sm text-muted-foreground">{notice}</p>}
            <div className="flex flex-wrap gap-2">
              {expired ? (
                <Button onClick={getCode} disabled={busy !== null}>
                  Lấy mã mới
                </Button>
              ) : null}
              {!expired && !waiting && busy !== "unlink" ? (
                <Button onClick={waitForMessage} disabled={busy !== null}>
                  Chờ lại
                </Button>
              ) : null}
              <Button variant="outline" onClick={cancel} disabled={busy !== null}>
                {busy === "unlink" ? "Đang huỷ..." : "Huỷ"}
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
