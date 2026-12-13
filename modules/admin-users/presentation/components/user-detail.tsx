"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import type { Role } from "@/modules/auth";
import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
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
import { Field, FieldDescription, FieldLabel } from "@/shared/components/rex/ui/field";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import { type AdminUser, ROLE_LABELS } from "../../domain/types";
import { updateUserRoleAction, updateUserStatusAction } from "../actions";
import { loginDate, nameOf } from "./user-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const ROLE_ITEMS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

/**
 * Chi tiết một tài khoản, mở theo `?id=`: đổi vai trò (bấm Lưu vai trò mới có hiệu lực), khoá/mở khoá
 * (khoá có hộp xác nhận). Tài khoản của chính mình chỉ để xem. Go vẫn kiểm quyền từng lần gọi.
 */
export function UserDetail({ user, isSelf, closeHref }: { user: AdminUser; isSelf: boolean; closeHref: string }) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [busy, startBusy] = useTransition();
  const [role, setRole] = useState<Role>(user.role);
  // Vai trò thật đổi (lưu xong, hoặc người khác đổi): bản nháp theo vai trò mới, không đè lên nó.
  const [seenRole, setSeenRole] = useState<Role>(user.role);
  if (user.role !== seenRole) {
    setSeenRole(user.role);
    setRole(user.role);
  }
  const [confirmLock, setConfirmLock] = useState(false);
  const locked = user.status === "disabled";

  const saveRole = () =>
    startBusy(async () => {
      const res = await updateUserRoleAction(user.id, role);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã đổi vai trò");
      router.refresh();
    });

  const setStatus = (status: "active" | "disabled") =>
    startBusy(async () => {
      const res = await updateUserStatusAction(user.id, status);
      setConfirmLock(false);
      if (res.error) return void toast.error(res.error);
      toast.success(status === "disabled" ? "Đã khoá tài khoản" : "Đã mở khoá tài khoản");
      router.refresh();
    });

  return (
    <RowDetail
      title={nameOf(user)}
      description={<span className="break-all">{user.email}</span>}
      header={
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={locked ? "outline" : "secondary"} className="font-normal">
            {locked ? "Đã khoá" : "Đang hoạt động"}
          </Badge>
          {isSelf && <Badge variant="secondary" className="font-normal">Bạn</Badge>}
        </div>
      }
      closeHref={closeHref}
      actions={(close) => (
        <>
          <Button variant="secondary" onClick={close} className={cn("flex-1 sm:flex-none", FOCUS)}>
            Đóng
          </Button>
          {!isSelf && (
            <Button onClick={saveRole} disabled={role === user.role || busy} className={cn("flex-1 sm:flex-none", FOCUS)}>
              {busy ? "Đang lưu…" : "Lưu vai trò"}
            </Button>
          )}
        </>
      )}
    >
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-5 gap-x-4 gap-y-2 text-sm">
          <dt className="col-span-2 text-muted-foreground">Vai trò hiện tại</dt>
          <dd className="col-span-3">{ROLE_LABELS[user.role]}</dd>
          <dt className="col-span-2 text-muted-foreground">Đăng nhập gần nhất</dt>
          <dd className="col-span-3">{loginDate(user.lastLoginAt)}</dd>
        </dl>

        {isSelf ? (
          <p className="text-sm text-muted-foreground">Đây là tài khoản của bạn: không tự đổi vai trò hay tự khoá được.</p>
        ) : (
          <>
            <Field>
              <FieldLabel htmlFor="user-role" className="font-normal text-muted-foreground">
                Vai trò
              </FieldLabel>
              <FilterSelect
                id="user-role"
                label="Vai trò"
                items={ROLE_ITEMS}
                value={role}
                onChange={(v) => setRole(v as Role)}
                mobile={mobile}
                className="@xl:w-full"
              />
              <FieldDescription>Chọn vai trò rồi bấm “Lưu vai trò”. Nhân viên và quản trị vào được trang quản trị.</FieldDescription>
            </Field>

            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Quyền đăng nhập</h3>
              {locked ? (
                <>
                  <p className="text-sm text-muted-foreground">Tài khoản đang bị khoá: không đăng nhập được.</p>
                  <Button variant="secondary" className={cn("w-fit", FOCUS)} disabled={busy} onClick={() => setStatus("active")}>
                    Mở khoá tài khoản
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">Khoá khi người này không còn làm việc cùng ELC.</p>
                  <AlertDialog open={confirmLock} onOpenChange={setConfirmLock}>
                    <Button
                      variant="ghost"
                      className={cn("w-fit text-destructive hover:text-destructive", FOCUS)}
                      disabled={busy}
                      onClick={() => setConfirmLock(true)}
                    >
                      Khoá tài khoản
                    </Button>
                    <AlertDialogContent size="sm">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Khoá tài khoản này?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {nameOf(user)} sẽ bị đăng xuất ngay lập tức và không đăng nhập lại được cho tới khi được mở khoá.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel variant="secondary" className={FOCUS}>
                          Giữ nguyên
                        </AlertDialogCancel>
                        <Button variant="destructive" className={FOCUS} disabled={busy} onClick={() => setStatus("disabled")}>
                          {busy ? "Đang khoá…" : "Khoá tài khoản"}
                        </Button>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </RowDetail>
  );
}
