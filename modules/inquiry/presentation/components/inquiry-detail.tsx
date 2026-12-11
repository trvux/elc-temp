"use client";

import { ChevronDownIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { RowDetail } from "@/shared/components/rex/patterns/row-detail";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/rex/ui/collapsible";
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
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/rex/ui/select";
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

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

// Nhãn ô nhập: nhạt như nhãn ở phần đọc, để tiêu đề mục (đậm vừa) đứng trên một bậc.
const LABEL = "font-normal text-muted-foreground";

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

/** Một mục đọc của chi tiết: tiêu đề rõ (chữ thường, đậm vừa) + nội dung cách đều. */
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

/** Cặp nhãn – giá trị, cột nhãn cố định 2/5 để các dòng thẳng hàng. */
function Facts({ rows, mono }: { rows: [string, React.ReactNode][]; mono?: boolean }) {
  return (
    <dl className="grid grid-cols-5 gap-x-4 gap-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="col-span-2 text-muted-foreground">{k}</dt>
          <dd
            className={cn(
              "col-span-3 break-words whitespace-pre-line",
              mono && "font-mono text-xs leading-5 break-all",
            )}
          >
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Chi tiết một yêu cầu, mở khi URL có `?id=` (khung `RowDetail`: Sheet/Drawer).
 * Trang gọi đặt `key` theo id: mở yêu cầu khác thì bản nháp khởi tạo lại.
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

  const title = inquiry.name || "Chưa có tên";
  const description = [inquiry.phone, CHANNEL_LABEL[inquiry.channel], dateTime(inquiry.createdAt)]
    .filter(Boolean)
    .join(" · ");
  // Thiếu tên hoặc SĐT (yêu cầu từ bấm Zalo/hotline) thì mở sẵn ô sửa, vì đó là việc cần làm.
  const missingIdentity = !inquiry.name.trim() || !inquiry.phone.trim();

  // Đầu: ai, liên hệ thế nào, và nút làm ngay. Trạng thái không lặp ở đây (nằm ở phần Kết quả).
  const header = (
    <>
      {priority && (
        <Badge variant="outline" className="w-fit font-normal">
          {priority.label}
        </Badge>
      )}
      {tel && (
        <div className="grid grid-cols-2 gap-2 pt-4">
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
      )}
    </>
  );

  const actions = (close: () => void) => (
    <>
      <Button variant="secondary" onClick={close} className={cn("flex-1 sm:flex-none", FOCUS)}>
        Đóng
      </Button>
      <Button
        onClick={save}
        disabled={!dirty || saving}
        className={cn("flex-1 sm:flex-none", FOCUS)}
      >
        {saving ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </>
  );

  const disclosure = cn(
    "group flex w-full items-center justify-between rounded-sm text-sm font-medium",
    FOCUS,
  );

  // Thân: đọc từ trên xuống theo việc của nhân viên: khách cần gì → kết quả xử lý → phần ít dùng.
  const content = (
    <>
      <Section title="Khách cần gì">
        <p className="text-sm">
          {LEAD_TYPE_LABEL[inquiry.leadType]}
          {interest ? ` · ${interest}` : ""}
        </p>
        {inquiry.message && (
          <blockquote className="rounded-lg bg-muted px-3 py-2.5 text-sm whitespace-pre-wrap">
            {inquiry.message}
          </blockquote>
        )}
        {qualify.length > 0 && (
          <Facts
            rows={qualify.map(([k, v]) => [QUALIFY_STEP_LABELS[k] ?? k, decodeQualifyValue(k, v)])}
          />
        )}
      </Section>

      {inquiry.attachments.length > 0 && (
        <>
          <Separator />
          <Section title={`Tệp khách gửi (${inquiry.attachments.length})`}>
            <InquiryAttachments inquiryId={inquiry.id} attachments={inquiry.attachments} />
          </Section>
        </>
      )}

      {inquiry.interestHistory.length > 0 && (
        <>
          <Separator />
          <Section title={`Đã xem trước khi liên hệ (${inquiry.interestHistory.length})`}>
            <Facts
              mono={false}
              rows={inquiry.interestHistory.map((t) => [
                dateTime(t.at),
                t.entityName || "Liên hệ chung",
              ])}
            />
          </Section>
        </>
      )}

      <Separator />

      <FieldSet className="gap-0">
        <FieldLegend variant="label">Kết quả xử lý</FieldLegend>
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="trang-thai" className={LABEL}>
              Trạng thái
            </FieldLabel>
            {/* Select trên máy tính, NativeSelect trên điện thoại (luật chon-component). */}
            {mobile ? (
              <NativeSelect
                id="trang-thai"
                value={status}
                onChange={(e) => setStatus(e.target.value as InquiryStatus)}
                className="w-full"
              >
                {INQUIRY_STATUSES.map((s) => (
                  <NativeSelectOption key={s.value} value={s.value}>
                    {s.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : (
              <Select
                items={INQUIRY_STATUSES}
                value={status}
                onValueChange={(v) => v && setStatus(v as InquiryStatus)}
              >
                <SelectTrigger id="trang-thai" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {INQUIRY_STATUSES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </Field>
          {status === "converted" && (
            <Field>
              <FieldLabel htmlFor="gia-tri" className={LABEL}>Giá trị đơn hàng (VNĐ)</FieldLabel>
              <Input
                id="gia-tri"
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="15000000"
                className="font-mono"
              />
              <FieldDescription>
                {inquiry.adsConversionSyncedAt
                  ? `Đã gửi Google Ads lúc ${dateTime(inquiry.adsConversionSyncedAt)}.`
                  : "Chưa gửi Google Ads."}
              </FieldDescription>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="ghi-chu" className={LABEL}>Ghi chú nội bộ</FieldLabel>
            <Textarea
              id="ghi-chu"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Đã gọi, khách hẹn gọi lại chiều mai…"
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      <Separator />

      <Collapsible defaultOpen={missingIdentity}>
        <CollapsibleTrigger className={disclosure}>
          Sửa tên, số điện thoại
          <ChevronDownIcon
            aria-hidden
            className="size-4 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <FieldGroup className="grid grid-cols-1 gap-4 pt-4 @xs:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ten" className={LABEL}>Họ tên</FieldLabel>
              <Input id="ten" value={name} onChange={(e) => setName(e.target.value)} placeholder="Chưa có" />
            </Field>
            <Field>
              <FieldLabel htmlFor="sdt" className={LABEL}>Số điện thoại</FieldLabel>
              <Input
                id="sdt"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Chưa có"
                className="font-mono"
              />
            </Field>
          </FieldGroup>
        </CollapsibleContent>
      </Collapsible>

      {utm.length > 0 && (
        <>
          <Separator />
          <Collapsible>
            <CollapsibleTrigger className={disclosure}>
              Nguồn quảng cáo
              <ChevronDownIcon
                aria-hidden
                className="size-4 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="pt-4">
                <Facts mono rows={utm} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </>
      )}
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
      {content}
    </RowDetail>
  );
}
