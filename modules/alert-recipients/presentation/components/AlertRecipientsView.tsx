import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/rex/ui/alert";
import { Badge } from "@/shared/components/rex/ui/badge";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import { cn } from "@/shared/lib/utils";

import {
  channelState,
  isMe,
  REASON_LABEL,
  type AlertRecipients,
  type ChannelRecipients,
} from "../../domain";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

type Me = { name: string; email: string };

function ChannelWarning({ label, channel }: { label: string; channel: ChannelRecipients }) {
  const state = channelState(channel);
  if (state === "ok") return null;
  return (
    <Alert variant="destructive">
      <AlertTriangleIcon aria-hidden />
      <AlertTitle>
        {state === "not-configured" ? `${label} chưa được cấu hình` : `${label} chưa có ai nhận`}
      </AlertTitle>
      <AlertDescription>
        {state === "not-configured"
          ? "Kênh này chưa được cấu hình trên máy chủ. Nếu hệ thống gặp sự cố, sẽ không có cảnh báo nào được gửi qua kênh này."
          : "Kênh này đã cấu hình nhưng chưa có ai nhận. Nếu hệ thống gặp sự cố, sẽ không ai biết qua kênh này."}
      </AlertDescription>
    </Alert>
  );
}

function ChannelPane({ title, kind, channel, me }: { title: string; kind: "email" | "zalo"; channel: ChannelRecipients; me: Me }) {
  const state = channelState(channel);
  return (
    <Pane title={title} description={state === "ok" ? `${channel.recipients.length} người` : undefined}>
      {state !== "ok" ? (
        <p className="text-sm text-muted-foreground">
          {state === "not-configured" ? "Chưa cấu hình trên máy chủ." : "Chưa có ai nhận."}
        </p>
      ) : (
        <ul className="flex flex-col">
          {channel.recipients.map((r, i) => (
            <li
              key={`${r.reason}-${r.name}-${r.detail ?? i}`}
              className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-b-0"
            >
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 break-words">
                <span className="min-w-0 break-words">{r.name}</span>
                {r.detail && <span className="font-mono text-xs text-muted-foreground">…{r.detail.replace(/^…+/, "")}</span>}
                {isMe(r, me, kind) && <Badge variant="secondary">Bạn</Badge>}
              </span>
              <Badge variant="outline">{REASON_LABEL[r.reason]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Pane>
  );
}

export function AlertRecipientsView({ data, me }: { data: AlertRecipients; me: Me }) {
  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Ai nhận cảnh báo</h1>
        <p className="text-sm text-muted-foreground" data-testid="summary">
          Email: {data.email.recipients.length} người. Zalo: {data.zalo.recipients.length} người.
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <ChannelWarning label="Email" channel={data.email} />
        <ChannelWarning label="Zalo" channel={data.zalo} />
        <div className="grid min-w-0 gap-1.5 lg:grid-cols-2">
          <ChannelPane title="Email" kind="email" channel={data.email} me={me} />
          <ChannelPane title="Zalo" kind="zalo" channel={data.zalo} me={me} />
        </div>
        <Pane title="Muốn thêm hoặc bớt người?">
          <ul className="flex flex-col gap-3 text-sm">
            <li>
              <b className="font-medium">{REASON_LABEL.account}:</b> đổi vai trò của tài khoản ở mục{" "}
              <Link href="/admin/users" className="underline underline-offset-3">Quản lý người dùng</Link>.
            </li>
            <li>
              <b className="font-medium">{REASON_LABEL.linked}:</b> người đó tự gắn Zalo ở mục Nhận cảnh báo Zalo trong{" "}
              <Link href="/admin/account" className="underline underline-offset-3">Tài khoản</Link>.
            </li>
            <li>
              <b className="font-medium">{REASON_LABEL.env}:</b> người quản trị máy chủ sửa file cấu hình. Trang này không có
              nút để đổi.
            </li>
          </ul>
        </Pane>
      </div>
    </>
  );
}

export function AlertRecipientsError({ message }: { message: string }) {
  return (
    <>
      <div className="px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Ai nhận cảnh báo</h1>
      </div>
      <Alert variant="destructive">
        <AlertTriangleIcon aria-hidden />
        <AlertTitle>Chưa xem được danh sách</AlertTitle>
        <AlertDescription>
          <p>{message}</p>
          <Link href="/admin/alerts" className={cn(buttonVariants({ size: "sm" }), FOCUS, "mt-3 w-fit")}>
            Thử lại
          </Link>
        </AlertDescription>
      </Alert>
    </>
  );
}

export function AlertRecipientsSkeleton() {
  return (
    <div role="status" aria-label="Đang tải" className="flex flex-col gap-1.5 px-3 pt-2">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-card" />
    </div>
  );
}
