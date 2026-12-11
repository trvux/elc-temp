"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { RowDetail } from "@/shared/components/rex/patterns/row-detail";
import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Separator } from "@/shared/components/rex/ui/separator";
import { cn } from "@/shared/lib/utils";

import { actionsFor, type UrlAction } from "../../application/urlList";
import { ENTITY_LABEL, type LedgerUrl, NOINDEX_LABEL, URL_STATUS_LABEL } from "../../domain/types";
import { createRedirectAction } from "../actions";
import { decideUrlAction } from "../url-actions";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

const ACTION_TEXT: Record<
  UrlAction,
  { button: string; hint: string; confirm: string; done: string }
> = {
  redirect: {
    button: "Chuyển tới…",
    hint: "Khách vào địa chỉ này sẽ được chuyển (308) tới địa chỉ mới.",
    confirm: "Tạo chuyển hướng",
    done: "Đã tạo chuyển hướng.",
  },
  gone: {
    button: "Gỡ 410",
    hint: "Ghi lại quyết định gỡ hẳn. Địa chỉ không hoạt động và không chuyển hướng vốn đã trả 410.",
    confirm: "Gỡ 410",
    done: "Đã ghi quyết định gỡ.",
  },
  undo: {
    button: "Hoàn tác",
    hint: "Bỏ quyết định gỡ, đường dẫn về trạng thái chưa quyết.",
    confirm: "Hoàn tác",
    done: "Đã hoàn tác.",
  },
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className={cn("text-sm", LABEL)}>{label}</dt>
      <dd className="text-sm break-all">{children}</dd>
    </div>
  );
}

/**
 * Chi tiết một đường dẫn trong sổ, mở theo `?duong=` trong khung `RowDetail`: thông tin trước,
 * rồi quyết định (chỉ những việc API cho phép với trạng thái này). Chọn việc, điền, bấm xác nhận.
 */
export function UrlDetail({ url, closeHref }: { url: LedgerUrl; closeHref: string }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const available = actionsFor(url);
  const [action, setAction] = useState<UrlAction | null>(null);
  const [toPath, setToPath] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);

  const toMissing = action === "redirect" && toPath.trim() === "";

  function submit() {
    if (!action) return;
    setTouched(true);
    if (toMissing) return;
    startSaving(async () => {
      const res =
        action === "redirect"
          ? await createRedirectAction({ fromPath: url.path, toPath: toPath.trim(), note })
          : await decideUrlAction({ path: url.path, decision: action, note });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(ACTION_TEXT[action].done);
      // Trạng thái đổi nên khung này không còn đúng: về danh sách (giữ bộ lọc) và tải lại.
      router.replace(closeHref, { scroll: false });
      router.refresh();
    });
  }

  const actions = (close: () => void) => (
    <>
      <Button
        variant="secondary"
        onClick={close}
        className={cn(action ? "hidden sm:inline-flex" : "flex-1 sm:flex-none", FOCUS)}
      >
        Đóng
      </Button>
      {action && (
        <Button
          variant={action === "gone" ? "destructive" : "default"}
          onClick={submit}
          disabled={saving}
          className={cn("flex-1 sm:flex-none", FOCUS)}
        >
          {saving ? "Đang lưu…" : ACTION_TEXT[action].confirm}
        </Button>
      )}
    </>
  );

  return (
    <RowDetail
      title={<span className="font-mono text-base break-all">{url.path}</span>}
      description={URL_STATUS_LABEL[url.status] + (url.keepGone ? " · giữ 410" : "")}
      actions={actions}
      closeHref={closeHref}
    >
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Thông tin</FieldLegend>
        <dl className="flex flex-col gap-4">
          {url.target && (
            <Row label="Đích">
              <span className="font-mono text-xs">{url.target}</span>
            </Row>
          )}
          <Row label="Loại">{ENTITY_LABEL[url.entityTable] ?? "-"}</Row>
          {url.noindexReason && <Row label="Noindex">{NOINDEX_LABEL[url.noindexReason]}</Row>}
          <Row label="Ghi chú">{url.note || "-"}</Row>
          <Row label="Đổi lúc">{dateTime(url.changedAt)}</Row>
        </dl>
      </FieldSet>

      {available.length > 0 && (
        <>
          <Separator />
          <FieldSet className="gap-0">
            <FieldLegend variant="label">Quyết định</FieldLegend>
            <FieldGroup className="gap-5">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn việc cần làm">
                {available.map((a) => (
                  <Button
                    key={a}
                    variant={action === a ? "default" : "secondary"}
                    size="sm"
                    aria-pressed={action === a}
                    onClick={() => {
                      setAction(a);
                      setTouched(false);
                    }}
                    className={FOCUS}
                  >
                    {ACTION_TEXT[a].button}
                  </Button>
                ))}
              </div>
              {action && (
                <>
                  <p className="text-sm text-muted-foreground">{ACTION_TEXT[action].hint}</p>
                  {action === "redirect" && (
                    <Field data-invalid={(touched && toMissing) || undefined}>
                      <FieldLabel htmlFor="chuyen-den" className={LABEL}>
                        Chuyển đến
                      </FieldLabel>
                      <Input
                        id="chuyen-den"
                        value={toPath}
                        onChange={(e) => setToPath(e.target.value)}
                        placeholder="/san-pham/…"
                        aria-invalid={(touched && toMissing) || undefined}
                        className="font-mono"
                      />
                      {touched && toMissing && (
                        <FieldDescription className="text-destructive">
                          Nhập đường dẫn đích.
                        </FieldDescription>
                      )}
                    </Field>
                  )}
                  <Field>
                    <FieldLabel htmlFor="ghi-chu" className={LABEL}>
                      Ghi chú
                    </FieldLabel>
                    <Input
                      id="ghi-chu"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={action === "redirect" ? "Vì sao đổi địa chỉ" : "Để trống thì giữ ghi chú cũ"}
                    />
                  </Field>
                </>
              )}
            </FieldGroup>
          </FieldSet>
        </>
      )}
    </RowDetail>
  );
}
