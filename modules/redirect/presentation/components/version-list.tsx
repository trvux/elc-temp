"use client";

import { RotateCcwIcon } from "lucide-react";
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
  DialogHeader,
  DialogTitle,
} from "@/shared/components/rex/ui/dialog";
import { Spinner } from "@/shared/components/rex/ui/spinner";

import { actorLabel, type RedirectChange, type RedirectVersion } from "../../domain/release";
import { getVersionAction, restoreVersionAction } from "../actions";
import { ChangeList, when } from "./change-list";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/** Các phiên bản đã đưa lên, mới nhất trước: ai, khi nào, đổi gì; xem thay đổi và khôi phục (vào nháp). */
export function VersionList({ versions }: { versions: RedirectVersion[] }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [viewing, setViewing] = useState<number | null>(null);
  const [restoring, setRestoring] = useState<number | null>(null);

  function restore(id: number) {
    startSaving(async () => {
      const res = await restoreVersionAction(id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Đã đưa vào nháp ${res.data?.items.length ?? 0} thay đổi để về bản ${id}. Xem trước rồi đưa lên.`,
      );
      for (const w of res.data?.warnings ?? []) toast.warning(w);
      setRestoring(null);
      router.refresh();
    });
  }

  if (versions.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có phiên bản nào.</p>;
  }

  return (
    <>
      <ol className="flex flex-col divide-y divide-border">
        {versions.map((v) => (
          <li
            key={v.id}
            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 @xl:flex-row @xl:items-center @xl:justify-between"
          >
            <div className="min-w-0">
              <p className="text-sm">
                Bản {v.id}
                {v.restoredFrom !== null && (
                  <Badge variant="secondary" className="ml-2 font-normal">
                    khôi phục từ bản {v.restoredFrom}
                  </Badge>
                )}
              </p>
              <p className="text-sm break-words text-muted-foreground">
                {actorLabel(v.publishedBy, v.publishedByName)} · {when(v.publishedAt)} · {v.changes}{" "}
                thay đổi
                {v.note && ` · ${v.note}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setViewing(v.id)} className={FOCUS}>
                Xem thay đổi
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setRestoring(v.id)} className={FOCUS}>
                <RotateCcwIcon aria-hidden />
                Khôi phục về bản này
              </Button>
            </div>
          </li>
        ))}
      </ol>

      <Dialog open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bản {viewing}</DialogTitle>
            <DialogDescription>Các thay đổi trong phiên bản này.</DialogDescription>
          </DialogHeader>
          {viewing !== null && <VersionChanges id={viewing} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={restoring !== null} onOpenChange={(o) => !o && setRestoring(null)}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Khôi phục về bản {restoring}?</AlertDialogTitle>
            <AlertDialogDescription>
              Các chuyển hướng bị đổi sau bản này sẽ được đưa về như lúc đó, vào nháp. Chưa có hiệu
              lực cho tới khi bạn xem trước và đưa lên. Chuyển hướng tự động do đổi slug được giữ
              nguyên.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Không khôi phục
            </AlertDialogCancel>
            <Button
              disabled={saving}
              onClick={() => restoring !== null && restore(restoring)}
              className={FOCUS}
            >
              {saving ? "Đang khôi phục…" : "Khôi phục"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function VersionChanges({ id }: { id: number }) {
  const [changes, setChanges] = useState<RedirectChange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getVersionAction(id).then((res) => {
      if (!alive) return;
      if (res.error) setError(res.error);
      else setChanges(res.data?.changes ?? []);
    });
    return () => {
      alive = false;
    };
  }, [id]);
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
