"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Controller, type Control } from "react-hook-form";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { FieldDescription, FieldError } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import { Textarea } from "@/shared/components/rex/ui/textarea";

import {
  BRIEF_FIELD_KINDS,
  BRIEF_KIND_LABEL,
  type BriefField,
  type BriefFieldKind,
} from "../../domain/brief-fields";
import type { ServiceFormValues } from "../hooks/useServiceForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const MAX_FIELDS = 12;

/**
 * Sửa các ô khách điền trước khi nhân viên báo giá: mỗi hàng một câu hỏi, kiểu trả lời và phần phụ của kiểu đó.
 * Mã lưu (nơi lưu câu trả lời của khách) tự sinh, không sửa ở đây để đổi chữ câu hỏi không làm mồ côi câu trả lời cũ.
 */
function BriefFieldsList({
  value,
  onChange,
}: {
  value: BriefField[];
  onChange: (fields: BriefField[]) => void;
}) {
  const update = (index: number, patch: Partial<BriefField>) =>
    onChange(value.map((f, i) => (i === index ? { ...f, ...patch } : f)));

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  // Đổi kiểu thì bỏ phần phụ của kiểu cũ; kiểu "Chọn một" bắt đầu với hai ô trống.
  const changeKind = (index: number, kind: BriefFieldKind) =>
    onChange(
      value.map((f, i) =>
        i === index
          ? { key: f.key, label: f.label, kind, ...(kind === "choice" ? { options: ["", ""] } : {}) }
          : f,
      ),
    );

  return (
    <div className="flex flex-col gap-4">
      {value.length === 0 && (
        <FieldDescription>
          Chưa có mục nào. Thêm những thông tin nhân viên cần biết để báo giá.
        </FieldDescription>
      )}

      {value.map((field, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3">
          <div className="flex flex-col gap-2 @xl:flex-row">
            <Input
              value={field.label}
              onChange={(e) => update(index, { label: e.target.value })}
              placeholder="Câu hỏi, ví dụ: Số phòng cần làm lạnh"
              maxLength={120}
              aria-label={`Mục ${index + 1}: câu hỏi`}
              className={FOCUS}
            />
            <NativeSelect
              aria-label={`Mục ${index + 1}: kiểu trả lời`}
              value={field.kind}
              onChange={(e) => changeKind(index, e.target.value as BriefFieldKind)}
              className="w-full shrink-0 rounded-md @xl:w-44 has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-solid has-[select:focus-visible]:outline-focus"
            >
              {BRIEF_FIELD_KINDS.map((kind) => (
                <NativeSelectOption key={kind} value={kind}>
                  {BRIEF_KIND_LABEL[kind]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          {field.kind === "number" && (
            <Input
              value={field.unit ?? ""}
              onChange={(e) => update(index, { unit: e.target.value })}
              placeholder="Đơn vị sau số (không bắt buộc), ví dụ: phòng"
              maxLength={20}
              aria-label={`Mục ${index + 1}: đơn vị`}
              className={FOCUS}
            />
          )}

          {field.kind === "choice" && (
            <Textarea
              value={(field.options ?? []).join("\n")}
              onChange={(e) => update(index, { options: e.target.value.split("\n") })}
              placeholder={"Mỗi dòng một lựa chọn (ít nhất 2)\nNhà phố\nBiệt thự"}
              rows={4}
              aria-label={`Mục ${index + 1}: các lựa chọn`}
              className={FOCUS}
            />
          )}

          {field.kind === "area" && (
            <FieldDescription>
              Khách chọn một khoảng diện tích có sẵn (dưới 50 m² đến trên 1.000 m²) hoặc “Chưa biết”.
            </FieldDescription>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {field.key ? `Mã lưu: ${field.key}` : "Mã lưu sẽ được tạo khi lưu"}
            </span>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Đưa mục ${index + 1} lên`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
                className={FOCUS}
              >
                <ArrowUpIcon aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Đưa mục ${index + 1} xuống`}
                disabled={index === value.length - 1}
                onClick={() => move(index, 1)}
                className={FOCUS}
              >
                <ArrowDownIcon aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Bỏ mục ${index + 1}`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className={FOCUS}
              >
                <Trash2Icon aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={value.length >= MAX_FIELDS}
        onClick={() => onChange([...value, { key: "", label: "", kind: "text" }])}
        className={`w-fit ${FOCUS}`}
      >
        <PlusIcon aria-hidden />
        Thêm mục
      </Button>
    </div>
  );
}

/** Nhóm "Thông tin khách cần gửi" của dịch vụ. */
export function ServiceBriefPane({ control }: { control: Control<ServiceFormValues> }) {
  return (
    <Pane
      title="Thông tin khách cần gửi để được báo giá"
      description="Hiện trên trang dịch vụ, trong tin nhắn Zalo và thành các ô khách điền ở form tư vấn (mỗi ô có nút “Chưa biết”). Mục để trống bị bỏ khi lưu."
    >
      <Controller
        control={control}
        name="briefFields"
        render={({ field, fieldState }) => (
          <>
            <BriefFieldsList value={field.value ?? []} onChange={field.onChange} />
            <FieldDescription>
              Mục hỏi địa chỉ, bản vẽ hoặc ảnh chỉ hiện trên trang và trong Zalo: form tư vấn đã có bước riêng cho
              khu vực và tệp đính kèm.
            </FieldDescription>
            {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
          </>
        )}
      />
    </Pane>
  );
}
