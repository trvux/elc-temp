"use client";

// Routing 1.7 (elc-temp#70): the shared draft, its preview and publish, the
// versions and the history of a path.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowCounterClockwise, Eye, X } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { AdminDialog } from "@/shared/components/organisms/layout/admin/admin-dialog";
import { DeleteDialog } from "@/shared/components/organisms/layout/admin/delete-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { ButtonGroup } from "@/shared/components/ui/button-group";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";

import { actorLabel, describeChange, describeDraft, RedirectChange, RedirectDraft } from "../../domain/release";
import {
  discardDraftAction,
  getDraftAction,
  getHistoryAction,
  getVersionAction,
  getVersionsAction,
  previewDraftAction,
  publishDraftAction,
  restoreVersionAction,
} from "../actions";

export const DRAFT_KEY = ["redirect-draft"];
const VERSIONS_KEY = ["redirect-versions"];

function when(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN");
}

export function useRedirectDraft() {
  return useQuery({
    queryKey: DRAFT_KEY,
    queryFn: async () => {
      const res = await getDraftAction();
      if (res.error) throw new Error(res.error);
      return res.data ?? [];
    },
  });
}

// Everything that can change after a draft edit, a publish or a restore.
export function useRefreshRedirects() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["redirects"] });
    queryClient.invalidateQueries({ queryKey: DRAFT_KEY });
    queryClient.invalidateQueries({ queryKey: VERSIONS_KEY });
  };
}

/** The pending changes, with preview/publish and discard. Renders nothing when the draft is empty. */
export function DraftPanel() {
  const { data: drafts = [] } = useRedirectDraft();
  const refresh = useRefreshRedirects();
  const [publishing, setPublishing] = useState(false);
  const [discardingAll, setDiscardingAll] = useState(false);

  const discard = useMutation({
    mutationFn: async (path?: string) => {
      const res = await discardDraftAction(path);
      if (res.error) throw new Error(res.error);
    },
    onSuccess: () => {
      setDiscardingAll(false);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (drafts.length === 0) return null;
  return (
    <section aria-labelledby="redirect-draft-title" className="mb-6 rounded-lg border border-primary/40 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div>
          <h2 id="redirect-draft-title" className="type-body font-semibold">
            Nháp: {drafts.length} thay đổi chưa có hiệu lực
          </h2>
          <p className="type-body-sm text-muted-foreground">Khách vẫn thấy chuyển hướng cũ cho tới khi bấm Đưa lên.</p>
        </div>
        <ButtonGroup>
          <Button variant="outline" onClick={() => setDiscardingAll(true)}>
            Bỏ nháp
          </Button>
          <Button onClick={() => setPublishing(true)}>
            <Eye size={16} className="mr-2" /> Xem trước và đưa lên
          </Button>
        </ButtonGroup>
      </div>
      <ul className="flex flex-col gap-1">
        {drafts.map((d) => (
          <DraftRow key={d.fromPath} draft={d} onDiscard={() => discard.mutate(d.fromPath)} />
        ))}
      </ul>

      <PublishDialog open={publishing} onClose={() => setPublishing(false)} onPublished={refresh} />
      <DeleteDialog
        open={discardingAll}
        onOpenChange={(open) => !open && setDiscardingAll(false)}
        onConfirm={() => discard.mutate(undefined)}
        title="Bỏ toàn bộ nháp?"
        description="Các thay đổi chưa đưa lên sẽ mất. Chuyển hướng đang chạy không đổi."
        isLoading={discard.isPending}
        confirmLabel="Vâng, bỏ nháp"
        loadingLabel="Đang bỏ..."
      />
    </section>
  );
}

function DraftRow({ draft, onDiscard }: { draft: RedirectDraft; onDiscard: () => void }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="type-body-sm min-w-0 break-all">
        <span className="type-mono">{draft.fromPath}</span> {describeDraft(draft)}
        {draft.restoredFrom !== null && (
          <Badge variant="secondary" className="ml-2">
            khôi phục bản {draft.restoredFrom}
          </Badge>
        )}
      </span>
      <Button variant="ghost" size="icon-sm" aria-label={`Bỏ nháp của ${draft.fromPath}`} onClick={onDiscard}>
        <X />
      </Button>
    </li>
  );
}

function PublishDialog({
  open,
  onClose,
  onPublished,
}: {
  open: boolean;
  onClose: () => void;
  onPublished: () => void;
}) {
  return (
    <AdminDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Xem trước và đưa lên"
      description="Đây là những gì sẽ đổi khi đưa lên, kể cả chuyển hướng khác được nối thẳng tới đích mới."
      size="2xl"
    >
      {/* mounted only while open: each opening runs a fresh preview */}
      {open && <PublishForm onClose={onClose} onPublished={onPublished} />}
    </AdminDialog>
  );
}

function PublishForm({ onClose, onPublished }: { onClose: () => void; onPublished: () => void }) {
  const [note, setNote] = useState("");
  const preview = useQuery({
    queryKey: ["redirect-preview"],
    queryFn: async () => {
      const res = await previewDraftAction();
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    cacheTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const publish = useMutation({
    mutationFn: async () => {
      const res = await publishDraftAction(note);
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onSuccess: (rel) => {
      toast.success(`Đã đưa lên: phiên bản ${rel?.version.id}`);
      onPublished();
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form
      className="flex flex-col gap-5 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        publish.mutate();
      }}
    >
      {preview.isLoading && <p className="type-body-sm text-muted-foreground">Đang xem trước...</p>}
      {preview.error instanceof Error && (
        <p role="alert" className="type-body-sm text-destructive">
          Không đưa lên được: {preview.error.message}
        </p>
      )}
      {preview.data && (
        <>
          <p className="type-body-sm">
            Sẽ thành phiên bản {preview.data.version.id}, {preview.data.changes.length} thay đổi:
          </p>
          <ChangeList changes={preview.data.changes} showActor={false} />
          <Field>
            <FieldLabel>Ghi chú cho phiên bản</FieldLabel>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Vì sao đổi" />
          </Field>
        </>
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={!preview.data || preview.isFetching || publish.isPending}>
          {publish.isPending ? "Đang đưa lên..." : "Đưa lên"}
        </Button>
      </div>
    </form>
  );
}

export function ChangeList({ changes, showActor = true }: { changes: RedirectChange[]; showActor?: boolean }) {
  if (changes.length === 0) return <p className="type-body-sm text-muted-foreground">Không có thay đổi.</p>;
  return (
    <ul className="flex flex-col gap-2 max-h-96 overflow-y-auto">
      {changes.map((c) => (
        <li key={c.seq} className="type-body-sm break-all">
          <span className="type-mono">{c.fromPath}</span>: {describeChange(c.before, c.after)}
          {showActor && (
            <span className="text-muted-foreground">
              {" "}
              · {actorLabel(c.actor, c.actorName)} · {when(c.changedAt)}
              {c.versionId !== null && ` · bản ${c.versionId}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Published versions, newest first: who, when, what, and restore. */
export function VersionList() {
  const refresh = useRefreshRedirects();
  const [open, setOpen] = useState<number | null>(null);
  const [restoring, setRestoring] = useState<number | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: VERSIONS_KEY,
    queryFn: async () => {
      const res = await getVersionsAction();
      if (res.error) throw new Error(res.error);
      return res.data;
    },
  });
  const restore = useMutation({
    mutationFn: async (id: number) => {
      const res = await restoreVersionAction(id);
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onSuccess: (r, id) => {
      toast.success(`Đã đưa vào nháp ${r?.items.length ?? 0} thay đổi để về bản ${id}. Xem trước rồi đưa lên.`);
      for (const w of r?.warnings ?? []) toast.warning(w);
      setRestoring(null);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="type-body-sm text-muted-foreground">Đang tải...</p>;
  if (error instanceof Error) return <p className="type-body-sm text-destructive">{error.message}</p>;
  const items = data?.items ?? [];
  if (items.length === 0) return <p className="type-body-sm text-muted-foreground">Chưa có phiên bản nào.</p>;

  return (
    <>
      <ol className="flex flex-col divide-y rounded-lg border">
        {items.map((v) => (
          <li key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="type-body font-semibold">
                Bản {v.id}
                {v.restoredFrom !== null && (
                  <Badge variant="secondary" className="ml-2">
                    khôi phục từ bản {v.restoredFrom}
                  </Badge>
                )}
              </p>
              <p className="type-body-sm text-muted-foreground break-words">
                {actorLabel(v.publishedBy, v.publishedByName)} · {when(v.publishedAt)} · {v.changes} thay đổi
                {v.note && ` · ${v.note}`}
              </p>
            </div>
            <ButtonGroup>
              <Button variant="outline" onClick={() => setOpen(v.id)}>
                Xem thay đổi
              </Button>
              <Button variant="outline" onClick={() => setRestoring(v.id)}>
                <ArrowCounterClockwise size={16} className="mr-2" /> Khôi phục về bản này
              </Button>
            </ButtonGroup>
          </li>
        ))}
      </ol>

      <AdminDialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)} title={`Bản ${open}`} size="2xl">
        {open !== null && <VersionChanges id={open} />}
      </AdminDialog>
      <DeleteDialog
        open={restoring !== null}
        onOpenChange={(o) => !o && setRestoring(null)}
        onConfirm={() => restoring !== null && restore.mutate(restoring)}
        title={`Khôi phục về bản ${restoring}?`}
        description="Các chuyển hướng bị đổi sau bản này sẽ được đưa về như lúc đó, vào nháp. Chưa có hiệu lực cho tới khi bạn xem trước và đưa lên. Chuyển hướng tự động do đổi slug được giữ nguyên."
        isLoading={restore.isPending}
        confirmLabel="Vâng, khôi phục"
        loadingLabel="Đang khôi phục..."
      />
    </>
  );
}

function VersionChanges({ id }: { id: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: [...VERSIONS_KEY, id],
    queryFn: async () => {
      const res = await getVersionAction(id);
      if (res.error) throw new Error(res.error);
      return res.data;
    },
  });
  return (
    <div className="p-6">
      {isLoading && <p className="type-body-sm text-muted-foreground">Đang tải...</p>}
      {error instanceof Error && <p className="type-body-sm text-destructive">{error.message}</p>}
      {data && <ChangeList changes={data.changes} />}
    </div>
  );
}

/** Every change to one path: who, what, when. */
export function HistoryDialog({ path, onClose }: { path: string | null; onClose: () => void }) {
  return (
    <AdminDialog
      open={path !== null}
      onOpenChange={(o) => !o && onClose()}
      title="Lịch sử"
      description={path ?? undefined}
      size="2xl"
    >
      {path !== null && <PathHistory path={path} />}
    </AdminDialog>
  );
}

function PathHistory({ path }: { path: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["redirect-history", path],
    queryFn: async () => {
      const res = await getHistoryAction(path);
      if (res.error) throw new Error(res.error);
      return res.data ?? [];
    },
  });
  return (
    <div className="p-6">
      {isLoading && <p className="type-body-sm text-muted-foreground">Đang tải...</p>}
      {error instanceof Error && <p className="type-body-sm text-destructive">{error.message}</p>}
      {data && <ChangeList changes={data} />}
    </div>
  );
}
