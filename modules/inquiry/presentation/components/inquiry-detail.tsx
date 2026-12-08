"use client";

import { ChevronDownIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/shared/components/ui/badge";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/shared/components/ui/drawer";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/ui/toggle-group";
import { cn } from "@/shared/lib/utils";

import { interestOf } from "../../application/inquiryList";
import {
  CHANNEL_LABEL,
  computeLeadPriority,
  decodeQualifyValue,
  INQUIRY_STATUSES,
  type Inquiry,
  type InquiryStatus,
  LEAD_TYPE_LABEL,
  QUALIFY_STEP_LABELS,
} from "../../domain";
import { updateInquiryDetailsAction, updateInquiryStatusAction } from "../actions";
import { InquiryAttachments } from "./inquiry-attachments";
import { InquiryStatusBadge } from "./inquiry-status-badge";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Chi tiết một yêu cầu, mở khi URL có `?id=`: Sheet bên phải (máy tính), Drawer từ dưới lên (điện thoại). Đóng thì quay về `closeHref` (giữ bộ lọc).
 * `key` theo id ở trang gọi, nên bản nháp luôn khởi tạo lại từ dữ liệu mới.
 */
export function InquiryDetail({
  inquiry,
  closeHref,
}: {
  inquiry: Inquiry;
  closeHref: string;
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(true);
  // Mở ra thì focus vào vùng nội dung (cuộn được bằng phím), không vào nút Gọi để Enter không lỡ gọi.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [saving, startSaving] = useTransition();
  const [status, setStatus] = useState<InquiryStatus>(inquiry.status);
  const [note, setNote] = useState(inquiry.internalNote ?? "");
  const [name, setName] = useState(inquiry.name);
  const [phone, setPhone] = useState(inquiry.phone);
  // Giữ dạng chữ để không giành giật với ô số khi đang gõ ("", "1."); đổi sang số lúc lưu.
  const [value, setValue] = useState(
    inquiry.conversionValue != null ? String(inquiry.conversionValue) : "",
  );

  const dirty =
    status !== inquiry.status ||
    note !== (inquiry.internalNote ?? "") ||
    name !== inquiry.name ||
    phone !== inquiry.phone ||
    value !== (inquiry.conversionValue != null ? String(inquiry.conversionValue) : "");

  const priority = computeLeadPriority(inquiry);
  const interest = interestOf(inquiry);
  const qualify = Object.entries(inquiry.qualifyData).filter(
    ([k]) => k !== "entityName",
  );
  const utm = [
    ["Nguồn", inquiry.utmSource],
    ["Kênh QC", inquiry.utmMedium],
    ["Chiến dịch", inquiry.utmCampaign],
    ["Từ khoá", inquiry.utmTerm],
    ["Nội dung", inquiry.utmContent],
    ["gclid", inquiry.gclid],
  ].filter((r): r is [string, string] => !!r[1]);
  const tel = inquiry.phone.replace(/[^\d+]/g, "");

  function close() {
    setOpen(false);
  }

  function save() {
    startSaving(async () => {
      const conversionValue = value.trim() === "" ? null : Number(value);
      if (conversionValue !== null && !(conversionValue >= 0)) {
        toast.error("Giá trị đơn hàng phải là số không âm.");
        return;
      }
      // Lưu tên/SĐT/giá trị trước rồi mới đổi trạng thái: Go đẩy chuyển đổi lên Google Ads
      // khi sang "Đã chốt" và phải thấy giá trị vừa nhập. Yêu cầu từ click chưa có tên/SĐT thì
      // bỏ qua bước này (Go bắt buộc tên và SĐT không rỗng khi gọi).
      if (name.trim() !== "" || phone.trim() !== "" || conversionValue !== null) {
        const res = await updateInquiryDetailsAction({
          id: inquiry.id,
          name,
          phone,
          conversionValue,
        });
        if (res.error) {
          toast.error(res.error);
          return;
        }
      }
      const res = await updateInquiryStatusAction({
        id: inquiry.id,
        status,
        internalNote: note,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Đã lưu yêu cầu.");
      router.refresh();
    });
  }

  const badges = (
    <div className="flex items-center gap-2 pr-8">
      <InquiryStatusBadge status={inquiry.status} />
      {priority && (
        <Badge variant="outline" className="font-normal">
          {priority.label}
        </Badge>
      )}
    </div>
  );
  const title = inquiry.name || "Chưa có tên";
  const description = [inquiry.phone, CHANNEL_LABEL[inquiry.channel], dateTime(inquiry.createdAt)]
    .filter(Boolean)
    .join(" · ");
  // Hai việc liên hệ ngay, chữ nói rõ việc gì; số điện thoại nằm ở dòng mô tả phía trên.
  const contact = tel && (
    <div className="grid grid-cols-2 gap-2 pt-3">
      <a href={`tel:${tel}`} className={cn(buttonVariants(), FOCUS)}>
        <PhoneIcon aria-hidden />
        Gọi điện
      </a>
      <a
        href={`https://zalo.me/${tel.replace(/^\+84/, "0")}`}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "secondary" }), FOCUS)}
      >
        <MessageCircleIcon aria-hidden />
        Nhắn Zalo
      </a>
    </div>
  );
  const actions = (
    <>
      <Button variant="secondary" onClick={close} className={cn("flex-1 sm:flex-none", FOCUS)}>
        Đóng
      </Button>
      <Button onClick={save} disabled={!dirty || saving} className={cn("flex-1 sm:flex-none", FOCUS)}>
        {saving ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </>
  );
  const rootProps = {
    open,
    onOpenChange: (next: boolean) => !next && close(),
    onOpenChangeComplete: (next: boolean) => {
      if (!next) router.push(closeHref, { scroll: false });
    },
  };
  const content = (
        <div
          ref={bodyRef}
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 pb-6 outline-none"
        >
          <Section title="Quan tâm">
            <p className="text-sm">
              {LEAD_TYPE_LABEL[inquiry.leadType]}
              {interest ? ` · ${interest}` : ""}
            </p>
          </Section>

          {inquiry.message && (
            <Section title="Lời nhắn">
              <p className="text-sm whitespace-pre-wrap">{inquiry.message}</p>
            </Section>
          )}

          {qualify.length > 0 && (
            <Section title="Câu trả lời">
              <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-1.5 text-sm">
                {qualify.map(([key, v]) => (
                  <div key={key} className="contents">
                    <dt className="text-muted-foreground">
                      {QUALIFY_STEP_LABELS[key] ?? key}
                    </dt>
                    <dd className="break-words whitespace-pre-line">
                      {decodeQualifyValue(key, v)}
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}

          {inquiry.attachments.length > 0 && (
            <Section title={`Tệp khách gửi (${inquiry.attachments.length})`}>
              <InquiryAttachments
                inquiryId={inquiry.id}
                attachments={inquiry.attachments}
              />
            </Section>
          )}

          {inquiry.interestHistory.length > 0 && (
            <Section title={`Đã xem trước khi liên hệ (${inquiry.interestHistory.length})`}>
              <ol className="flex flex-col gap-1 text-sm">
                {inquiry.interestHistory.map((t, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                      {dateTime(t.at)}
                    </span>
                    <span className="min-w-0 break-words">
                      {t.entityName || "Liên hệ chung"}
                    </span>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {utm.length > 0 && (
            <Collapsible>
              <CollapsibleTrigger className="group flex items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                Nguồn quảng cáo
                <ChevronDownIcon
                  aria-hidden
                  className="size-3.5 transition-transform group-data-panel-open:rotate-180"
                />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <dl className="mt-2 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-1.5 text-sm">
                  {utm.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-mono text-xs leading-5 break-all">{v}</dd>
                    </div>
                  ))}
                </dl>
              </CollapsibleContent>
            </Collapsible>
          )}

          <section
            aria-labelledby="xu-ly"
            className="@container flex flex-col gap-4 rounded-xl bg-muted p-4"
          >
            <h3 id="xu-ly" className="text-sm">
              Xử lý
            </h3>
            <Field>
              <FieldLabel id="trang-thai-label">Trạng thái</FieldLabel>
              <ToggleGroup
                aria-labelledby="trang-thai-label"
                value={[status]}
                onValueChange={(v: string[]) => v[0] && setStatus(v[0] as InquiryStatus)}
                spacing={2}
                className="grid w-full grid-cols-2 @xs:grid-cols-4"
              >
                {INQUIRY_STATUSES.map((s) => (
                  <ToggleGroupItem
                    key={s.value}
                    value={s.value}
                    size="sm"
                    className={cn("h-9 rounded-full bg-card px-3 font-normal hover:bg-card/70 aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0", FOCUS)}
                  >
                    {s.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            {status === "converted" && (
              <Field>
                <FieldLabel htmlFor="gia-tri">Giá trị đơn hàng (VNĐ)</FieldLabel>
                <Input
                  id="gia-tri"
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="15000000"
                  className="bg-card font-mono"
                />
                <FieldDescription>
                  {inquiry.adsConversionSyncedAt
                    ? `Đã gửi Google Ads lúc ${dateTime(inquiry.adsConversionSyncedAt)}.`
                    : "Chưa gửi Google Ads."}
                </FieldDescription>
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="ten">Họ tên</FieldLabel>
                <Input
                  id="ten"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Chưa có"
                  className="bg-card"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="sdt">Số điện thoại</FieldLabel>
                <Input
                  id="sdt"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Chưa có"
                  className="bg-card font-mono"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="ghi-chu">Ghi chú nội bộ</FieldLabel>
              <Textarea
                id="ghi-chu"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Đã gọi, khách hẹn gọi lại chiều mai…"
                className="bg-card"
              />
            </Field>
          </section>
        </div>

  );

  // Chi tiết dòng ở admin: Sheet trên máy tính, Drawer trên điện thoại (luật chon-component).
  if (mobile) {
    return (
      <Drawer {...rootProps} swipeDirection="down" showSwipeHandle>
        <DrawerContent initialFocus={bodyRef}>
          <DrawerHeader className="gap-1 px-6 pt-2 pb-4 group-data-[swipe-axis=y]/drawer-popup:text-left">
            {badges}
            <DrawerTitle className="text-xl font-normal tracking-tight">{title}</DrawerTitle>
            <DrawerDescription className="font-mono text-xs">{description}</DrawerDescription>
            {contact}
          </DrawerHeader>
          {content}
          <DrawerFooter className="flex-row gap-2 border-t px-6 py-4">{actions}</DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet {...rootProps}>
      <SheetContent initialFocus={bodyRef} className="gap-0 data-[side=right]:sm:max-w-md">
        <SheetHeader className="gap-1 p-6 pb-4">
          {badges}
          <SheetTitle className="text-xl font-normal tracking-tight">{title}</SheetTitle>
          <SheetDescription className="font-mono text-xs">{description}</SheetDescription>
          {contact}
        </SheetHeader>
        {content}
        <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">{actions}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
