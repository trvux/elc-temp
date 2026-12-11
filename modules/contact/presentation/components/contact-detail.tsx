"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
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
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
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
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/rex/ui/select";
import { Separator } from "@/shared/components/rex/ui/separator";
import { Switch } from "@/shared/components/rex/ui/switch";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import { typeLabel } from "../../application/contactList";
import { CONTACT_TYPES, type Contact } from "../../domain";
import { createContactAction, deleteContactAction, updateContactAction } from "../actions";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
// Nhãn ô nhập nhạt, để tiêu đề mục (đậm vừa) đứng trên một bậc.
const LABEL = "font-normal text-muted-foreground";

/** Gợi ý ô giá trị theo loại kênh: nhân viên biết ghi gì. */
const VALUE_HINT: Record<string, { placeholder: string; description: string }> = {
  phone: { placeholder: "Ví dụ 0901 234 567", description: "Số điện thoại, khách bấm để gọi." },
  zalo: { placeholder: "Ví dụ 0901 234 567", description: "Số điện thoại đăng ký Zalo." },
  email: { placeholder: "Ví dụ ten@elc.vn", description: "Địa chỉ email nhận thư." },
  messenger: { placeholder: "ELCdienmay", description: "Tên trang Facebook (phần sau m.me/)." },
  facebook: { placeholder: "ELCdienmay", description: "Tên trang hoặc đường dẫn đầy đủ." },
  tiktok: { placeholder: "@elcdienmay", description: "Tên tài khoản hoặc đường dẫn đầy đủ." },
  youtube: { placeholder: "@elcdienmay", description: "Tên kênh hoặc đường dẫn đầy đủ." },
  website: { placeholder: "https://…", description: "Đường dẫn đầy đủ." },
};

/**
 * Xem và sửa một kênh liên hệ (hoặc thêm mới khi `contact` rỗng), mở theo `?id=` trong khung
 * `RowDetail`. Thứ tự theo việc của nhân viên: đang hiện ở đâu → sửa nội dung → hiện/ẩn, thứ tự
 * → xoá (ít dùng, cuối chân khung, hỏi lại).
 */
export function ContactDetail({
  contact,
  closeHref,
  canDelete,
}: {
  contact: Contact | null;
  closeHref: string;
  /** Có quyền xoá (content:delete). Không có thì ẩn nút; tắt "Hiện trên website" thay thế. */
  canDelete: boolean;
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [saving, startSaving] = useTransition();
  const [type, setType] = useState<string>(contact?.type ?? "phone");
  const [label, setLabel] = useState(contact?.label ?? "");
  const [value, setValue] = useState(contact?.value ?? "");
  const [order, setOrder] = useState(String(contact?.orderIndex ?? 0));
  const [active, setActive] = useState(contact?.isActive ?? true);
  const [touched, setTouched] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const valueRef = useRef<HTMLInputElement>(null);

  const isNew = !contact;
  const dirty =
    isNew ||
    type !== contact.type ||
    label !== (contact.label ?? "") ||
    value !== contact.value ||
    order !== String(contact.orderIndex) ||
    active !== contact.isActive;
  const valueMissing = value.trim() === "";
  const hint = VALUE_HINT[type];
  const typeItems = CONTACT_TYPES.some((t) => t.value === type)
    ? CONTACT_TYPES.map((t) => ({ value: t.value as string, label: t.label as string }))
    : [{ value: type, label: type }, ...CONTACT_TYPES];

  function save(close: () => void) {
    setTouched(true);
    if (valueMissing) {
      valueRef.current?.focus();
      return;
    }
    startSaving(async () => {
      const input = {
        type,
        label: label.trim() || null,
        value: value.trim(),
        isActive: active,
        orderIndex: Number(order) || 0,
      };
      const res = contact
        ? await updateContactAction({ id: contact.id, ...input })
        : await createContactAction(input);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(isNew ? "Đã thêm kênh liên hệ." : "Đã lưu kênh liên hệ.");
      if (isNew) close();
      else router.refresh();
    });
  }

  function remove() {
    if (!contact) return;
    startSaving(async () => {
      const res = await deleteContactAction(contact.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setConfirmDelete(false);
      toast.success("Đã xoá kênh liên hệ.");
      // Danh sách tải lại làm khung này bị gỡ trước khi kịp đóng, nên tự bỏ `?id=`.
      router.replace(closeHref, { scroll: false });
    });
  }

  const title = isNew ? "Thêm kênh liên hệ" : contact.label || typeLabel(contact.type);
  const description = isNew
    ? undefined
    : `${typeLabel(contact.type)} · ${contact.isActive ? "đang hiện trên website" : "đang ẩn"}`;

  // Đầu khung: thử ngay đường dẫn khách sẽ bấm (gọi, mở Zalo...).
  const header = contact?.href ? (
    <div className="pt-4">
      <a
        href={contact.href}
        target={contact.isExternal ? "_blank" : undefined}
        rel={contact.isExternal ? "noopener noreferrer" : undefined}
        className={cn(buttonVariants({ variant: "secondary" }), "w-full", FOCUS)}
      >
        <ExternalLinkIcon aria-hidden />
        Mở thử như khách bấm
      </a>
    </div>
  ) : null;

  const actions = (close: () => void) => (
    <>
      {!isNew && canDelete && (
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <Button
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            disabled={saving}
            className={cn("mr-auto text-destructive hover:text-destructive", FOCUS)}
          >
            Xoá kênh
          </Button>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Xoá kênh “{title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                Kênh biến mất khỏi website ngay. Muốn tạm giấu thì tắt “Hiện trên website” thay vì
                xoá.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="secondary" className={FOCUS}>
                Giữ lại
              </AlertDialogCancel>
              <Button
                variant="destructive"
                onClick={remove}
                disabled={saving}
                className={FOCUS}
              >
                {saving ? "Đang xoá…" : "Xoá kênh"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <Button
        variant="secondary"
        onClick={close}
        className={cn(!isNew && canDelete ? "hidden sm:inline-flex" : "flex-1 sm:flex-none", FOCUS)}
      >
        Đóng
      </Button>
      <Button
        onClick={() => save(close)}
        disabled={!dirty || saving}
        className={cn("flex-1 sm:flex-none", FOCUS)}
      >
        {saving ? "Đang lưu…" : isNew ? "Thêm kênh" : "Lưu thay đổi"}
      </Button>
    </>
  );

  return (
    <RowDetail
      title={title}
      description={description}
      header={header}
      actions={actions}
      closeHref={closeHref}
    >
      <FieldSet className="gap-0">
        <FieldLegend variant="label">Nội dung kênh</FieldLegend>
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="loai" className={LABEL}>
              Loại kênh
            </FieldLabel>
            {/* Select trên máy tính, NativeSelect trên điện thoại (luật chon-component). */}
            {mobile ? (
              <NativeSelect
                id="loai"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full"
              >
                {typeItems.map((t) => (
                  <NativeSelectOption key={t.value} value={t.value}>
                    {t.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : (
              <Select items={typeItems} value={type} onValueChange={(v) => v && setType(String(v))}>
                <SelectTrigger id="loai" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {typeItems.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </Field>
          <Field data-invalid={(touched && valueMissing) || undefined}>
            <FieldLabel htmlFor="gia-tri" className={LABEL}>
              Số, địa chỉ
            </FieldLabel>
            <Input
              id="gia-tri"
              ref={valueRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={hint?.placeholder}
              aria-invalid={(touched && valueMissing) || undefined}
              className="font-mono"
            />
            {touched && valueMissing ? (
              <FieldError>Nhập số hoặc địa chỉ của kênh.</FieldError>
            ) : (
              hint && <FieldDescription>{hint.description}</FieldDescription>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="nhan" className={LABEL}>
              Nhãn hiện cho khách
            </FieldLabel>
            <Input
              id="nhan"
              value={label}
              maxLength={100}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={typeLabel(type)}
            />
            <FieldDescription>Để trống thì dùng tên loại kênh.</FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>

      <Separator />

      <FieldSet className="gap-0">
        <FieldLegend variant="label">Hiển thị</FieldLegend>
        <FieldGroup className="gap-5">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="hien" className="font-normal">
                Hiện trên website
              </FieldLabel>
              <FieldDescription>Tắt để tạm giấu mà không mất thông tin.</FieldDescription>
            </FieldContent>
            <Switch id="hien" checked={active} onCheckedChange={setActive} className={FOCUS} />
          </Field>
          <Field>
            <FieldLabel htmlFor="thu-tu" className={LABEL}>
              Thứ tự
            </FieldLabel>
            <Input
              id="thu-tu"
              inputMode="numeric"
              value={order}
              onChange={(e) => setOrder(e.target.value.replace(/[^\d]/g, ""))}
              className="w-24 font-mono"
            />
            <FieldDescription>
              Số nhỏ đứng trước. Website luôn xếp Điện thoại, Zalo, Messenger, Facebook, Email
              lên đầu; thứ tự dùng cho các kênh còn lại.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </RowDetail>
  );
}
