"use client";

import { EyeIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/rex/ui/dialog";
import { Field, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { cn } from "@/shared/lib/utils";

import { describeDraft, type RedirectDraft, type RedirectRelease } from "../../domain/release";
import { discardDraftAction, previewDraftAction, publishDraftAction } from "../actions";
import { ChangeList } from "./change-list";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Nháp dùng chung: các thay đổi chưa có hiệu lực. Xem trước rồi mới đưa lên (mỗi lần đưa lên là một
 * phiên bản), hoặc bỏ nháp. Không hiện gì khi nháp trống.
 */
export function DraftPanel({ drafts }: { drafts: RedirectDraft[] }) {
  const router = useRouter();
  const [busy, startBusy] = useTransition();
  const [publishing, setPublishing] = useState(false);
  const [discardingAll, setDiscardingAll] = useState(false);

  function discard(path?: string) {
    startBusy(async () => {
      const res = await discardDraftAction(path);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setDiscardingAll(false);
      router.refresh();
    });
  }

  if (drafts.length === 0) return null;
  return (
    <section
      aria-labelledby="nhap-tieu-de"
      className="mb-1.5 flex min-w-0 flex-col gap-4 rounded-xl border border-primary/40 bg-card p-6"
    >
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="nhap-tieu-de" className="text-base font-normal tracking-tight">
            Nháp: {drafts.length} thay đổi chưa có hiệu lực
          </h2>
          <p className="text-sm text-muted-foreground">
            Khách vẫn thấy chuyển hướng cũ cho tới khi bấm Đưa lên.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setDiscardingAll(true)} className={FOCUS}>
            Bỏ nháp
          </Button>
          <Button onClick={() => setPublishing(true)} className={FOCUS}>
            <EyeIcon aria-hidden />
            Xem trước và đưa lên
          </Button>
        </div>
      </div>

      <ul className="flex flex-col gap-1">
        {drafts.map((d) => (
          <li key={d.fromPath} className="flex items-center justify-between gap-3">
            <span className="min-w-0 text-sm break-all">
              <span className="font-mono text-xs">{d.fromPath}</span> {describeDraft(d)}
              {d.restoredFrom !== null && (
                <Badge variant="secondary" className="ml-2 font-normal">
                  khôi phục bản {d.restoredFrom}
                </Badge>
              )}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Bỏ nháp của ${d.fromPath}`}
              disabled={busy}
              onClick={() => discard(d.fromPath)}
              className={FOCUS}
            >
              <XIcon />
            </Button>
          </li>
        ))}
      </ul>

      <PublishDialog open={publishing} onClose={() => setPublishing(false)} />

      <AlertDialog open={discardingAll} onOpenChange={setDiscardingAll}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Bỏ toàn bộ nháp?</AlertDialogTitle>
            <AlertDialogDescription>
              Các thay đổi chưa đưa lên sẽ mất. Chuyển hướng đang chạy không đổi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ nháp
            </AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={() => discard()} className={FOCUS}>
              {busy ? "Đang bỏ…" : "Bỏ nháp"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Mở ra là chạy xem trước mới (chỉ dựng khi mở); bấm Đưa lên mới ghi phiên bản. */
function PublishDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Xem trước và đưa lên</DialogTitle>
          <DialogDescription>
            Đây là những gì sẽ đổi khi đưa lên, kể cả chuyển hướng khác được nối thẳng tới đích mới.
          </DialogDescription>
        </DialogHeader>
        {open && <PublishBody onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function PublishBody({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<RedirectRelease | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    previewDraftAction().then((res) => {
      if (!alive) return;
      if (res.error) setError(res.error);
      else setPreview(res.data);
    });
    return () => {
      alive = false;
    };
  }, []);

  function publish() {
    startSaving(async () => {
      const res = await publishDraftAction(note);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`Đã đưa lên: phiên bản ${res.data?.version.id}`);
      onClose();
      router.refresh();
    });
  }

  return (
    <>
      <div className={cn("flex min-h-24 flex-col gap-4")}>
        {!preview && !error && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Đang xem trước…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            Không đưa lên được: {error}
          </p>
        )}
        {preview && (
          <>
            <p className="text-sm">
              Sẽ thành phiên bản {preview.version.id}, {preview.changes.length} thay đổi:
            </p>
            <ChangeList changes={preview.changes} showActor={false} />
            <Field>
              <FieldLabel htmlFor="ghi-chu-phien-ban" className="font-normal text-muted-foreground">
                Ghi chú cho phiên bản
              </FieldLabel>
              <Input
                id="ghi-chu-phien-ban"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Vì sao đổi"
              />
            </Field>
          </>
        )}
      </div>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose} className={FOCUS}>
          Hủy
        </Button>
        <Button onClick={publish} disabled={!preview || saving} className={FOCUS}>
          {saving ? "Đang đưa lên…" : "Đưa lên"}
        </Button>
      </DialogFooter>
    </>
  );
}
