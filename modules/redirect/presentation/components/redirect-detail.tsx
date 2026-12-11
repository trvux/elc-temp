"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { RowDetail } from "@/shared/components/rex/patterns/row-detail";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/rex/ui/alert-dialog";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Separator } from "@/shared/components/rex/ui/separator";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { Switch } from "@/shared/components/rex/ui/switch";
import { cn } from "@/shared/lib/utils";

import { describeDraft, pendingActive, type RedirectChange, type RedirectDraft } from "../../domain/release";
import { type Redirect, SOURCE_LABEL } from "../../domain/types";
import {
  createRedirectAction,
  deleteRedirectAction,
  getHistoryAction,
  updateRedirectAction,
} from "../actions";
import { ChangeList } from "./change-list";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/**
 * Xem và sửa một chuyển hướng (hoặc thêm mới khi `redirect` rỗng), mở theo `?id=` trong khung
 * `RowDetail`. Mọi lưu, bật/tắt, xoá đều vào **nháp**, chưa có hiệu lực tới khi đưa lên.
 * Thứ tự: nội dung → bật/tắt → lịch sử → xoá (ít dùng, cuối chân khung, hỏi lại).
 */
export function RedirectDetail({
  redirect,
  draft,
  closeHref,
}: {
  redirect: Redirect | null;
  draft?: RedirectDraft;
  closeHref: string;
}) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const isNew = !redirect;
  const [fromPath, setFromPath] = useState(redirect?.fromPath ?? "");
  const [toPath, setToPath] = useState(redirect?.toPath ?? "");
  const [note, setNote] = useState(redirect?.note ?? "");
  const [active, setActive] = useState(redirect ? pendingActive(draft, redirect.isActive) : true);
  const [touched, setTouched] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);

  const published = redirect ? pendingActive(draft, redirect.isActive) : true;
  const dirty =
    isNew ||
    toPath !== redirect.toPath ||
    note !== redirect.note ||
    active !== published;
  const fromMissing = isNew && fromPath.trim() === "";
  const toMissing = toPath.trim() === "";

  function save(close: () => void) {
    setTouched(true);
    if (fromMissing) return fromRef.current?.focus();
    if (toMissing) return toRef.current?.focus();
    startSaving(async () => {
      let res;
      if (redirect) {
        // Chỉ gửi phần đã đổi: bật/tắt không kéo theo ghi đè đích hay ghi chú.
        res = await updateRedirectAction({
          id: redirect.id,
          ...(toPath !== redirect.toPath && { toPath: toPath.trim() }),
          ...(note !== redirect.note && { note }),
          ...(active !== published && { isActive: active }),
        });
      } else {
        res = await createRedirectAction({ fromPath: fromPath.trim(), toPath: toPath.trim(), note });
      }
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Đã lưu vào nháp. Bấm Xem trước và đưa lên để có hiệu lực.");
      if (isNew) close();
      else router.refresh();
    });
  }

  function remove() {
    if (!redirect) return;
    startSaving(async () => {
      const res = await deleteRedirectAction(redirect.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setConfirmDelete(false);
      toast.success("Đã đưa việc xoá vào nháp.");
      router.replace(closeHref, { scroll: false });
      router.refresh();
    });
  }

  const actions = (close: () => void) => (
    <>
      {!isNew && (
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <Button
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            disabled={saving}
            className={cn("mr-auto text-destructive hover:text-destructive", FOCUS)}
          >
            Xoá
          </Button>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Xoá chuyển hướng?</AlertDialogTitle>
              <AlertDialogDescription>
                Việc xoá được lưu vào nháp. Khi đưa lên, {redirect.fromPath} không còn chuyển hướng
                và sẽ trả lỗi 410 nếu không còn trang nào dùng địa chỉ này. Muốn tạm dừng thì tắt
                “Đang bật” thay vì xoá.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="secondary" className={FOCUS}>
                Giữ lại
              </AlertDialogCancel>
              <Button variant="destructive" onClick={remove} disabled={saving} className={FOCUS}>
                {saving ? "Đang xoá…" : "Xoá"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <Button
        variant="secondary"
        onClick={close}
        className={cn(!isNew ? "hidden sm:inline-flex" : "flex-1 sm:flex-none", FOCUS)}
      >
        Đóng
      </Button>
      <Button
        onClick={() => save(close)}
        disabled={!dirty || saving}
        className={cn("flex-1 sm:flex-none", FOCUS)}
      >
        {saving ? "Đang lưu…" : isNew ? "Thêm chuyển hướng" : "Lưu vào nháp"}
      </Button>
    </>
  );

  return (
    <RowDetail
      title={
        isNew ? (
          "Thêm chuyển hướng"
        ) : (
          <span className="font-mono text-base break-all">{redirect.fromPath}</span>
        )
      }
      description={
        isNew ? undefined : (
          <>
            {SOURCE_LABEL[redirect.source]}
            {draft && ` · nháp: ${describeDraft(draft)}`}
          </>
        )
      }
      actions={actions}
      closeHref={closeHref}
    >
      {draft && (
        <Badge variant="outline" className="w-fit font-normal">
          Có thay đổi trong nháp, chưa có hiệu lực
        </Badge>
      )}
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Nội dung</FieldLegend>
        <FieldGroup className="gap-5">
          {isNew && (
            <Field data-invalid={(touched && fromMissing) || undefined}>
              <FieldLabel htmlFor="duong-dan-cu" className={LABEL}>
                Đường dẫn cũ
              </FieldLabel>
              <Input
                id="duong-dan-cu"
                ref={fromRef}
                value={fromPath}
                onChange={(e) => setFromPath(e.target.value)}
                placeholder="/dich-vu/ten-cu"
                aria-invalid={(touched && fromMissing) || undefined}
                className="font-mono"
              />
              {touched && fromMissing ? (
                <FieldError>Nhập đường dẫn cũ.</FieldError>
              ) : (
                <FieldDescription>Đường dẫn trên website. Có thể dán cả URL đầy đủ.</FieldDescription>
              )}
            </Field>
          )}
          <Field data-invalid={(touched && toMissing) || undefined}>
            <FieldLabel htmlFor="chuyen-den" className={LABEL}>
              Chuyển đến
            </FieldLabel>
            <Input
              id="chuyen-den"
              ref={toRef}
              value={toPath}
              onChange={(e) => setToPath(e.target.value)}
              placeholder="/dich-vu/ten-moi"
              aria-invalid={(touched && toMissing) || undefined}
              className="font-mono"
            />
            {touched && toMissing ? (
              <FieldError>Nhập đường dẫn đích.</FieldError>
            ) : (
              <FieldDescription>
                Nếu đích cũng đang chuyển hướng, hệ thống tự nối thẳng tới đích cuối và chặn vòng lặp.
              </FieldDescription>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="ghi-chu" className={LABEL}>
              Ghi chú
            </FieldLabel>
            <Input
              id="ghi-chu"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Vì sao đổi địa chỉ"
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      {!isNew && (
        <>
          <Separator />
          <FieldSet className="gap-0">
            <FieldLegend variant="label">Trạng thái</FieldLegend>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="dang-bat" className="font-normal">
                  Đang bật
                </FieldLabel>
                <FieldDescription>Tắt để tạm dừng mà không mất chuyển hướng.</FieldDescription>
              </FieldContent>
              <Switch id="dang-bat" checked={active} onCheckedChange={setActive} className={FOCUS} />
            </Field>
          </FieldSet>

          <Separator />
          <FieldSet className="gap-0">
            <FieldLegend variant="label">Lịch sử</FieldLegend>
            <PathHistory path={redirect.fromPath} />
          </FieldSet>
        </>
      )}
    </RowDetail>
  );
}

/** Mọi thay đổi của một đường dẫn: ai, đổi gì, khi nào. Tải khi mở khung. */
function PathHistory({ path }: { path: string }) {
  const [changes, setChanges] = useState<RedirectChange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getHistoryAction(path).then((res) => {
      if (!alive) return;
      if (res.error) setError(res.error);
      else setChanges(res.data ?? []);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!changes) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Đang tải…
      </p>
    );
  }
  return <ChangeList changes={changes} />;
}
