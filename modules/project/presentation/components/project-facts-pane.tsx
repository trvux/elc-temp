"use client";

import { useState } from "react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Checkbox } from "@/shared/components/rex/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import { PROVINCES, currentProvinceFor, provinceLabel } from "../../domain/provinces";
import { projectCondition } from "../../domain/types";
import type { ProjectFormValues } from "../hooks/useProjectForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const NONE = "none";

const SUGGESTED_BRANDS = [
  "Daikin",
  "Menred",
  "Hagisu",
  "Reetech",
  "LG",
  "Panasonic",
  "Mitsubishi Electric",
  "Toshiba",
  "Samsung",
  "Gree",
];

const PRECISION = [
  { value: "day", label: "Biết ngày cụ thể" },
  { value: "month", label: "Chỉ biết tháng/năm" },
  { value: "year", label: "Chỉ biết năm" },
  { value: "unknown", label: "Chưa rõ" },
];

const CONDITION_LABEL = {
  new: "Thiết bị mới",
  used: "Thiết bị qua sử dụng",
  mixed: "Hỗn hợp (mới và qua sử dụng)",
} as const;

type NumberName =
  | "facts.indoorUnits"
  | "facts.capacityHp"
  | "facts.airflowM3h"
  | "facts.areaM2"
  | "facts.floors"
  | "facts.durationDays"
  | "facts.warrantyMonths";

/** Ô số liệu: để trống nghĩa là "chưa biết" (null), không bao giờ là 0. */
function NumberFact({
  form,
  name,
  label,
  hint,
  step,
}: {
  form: UseFormReturn<ProjectFormValues>;
  name: NumberName;
  label: string;
  hint?: string;
  step?: string;
}) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor={name} className={LABEL}>
            {label}
          </FieldLabel>
          <Input
            id={name}
            type="number"
            inputMode="decimal"
            min={0}
            step={step ?? "1"}
            value={field.value ?? ""}
            onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
            aria-invalid={fieldState.invalid || undefined}
            className={FOCUS}
          />
          {fieldState.error ? (
            <FieldError>{fieldState.error.message}</FieldError>
          ) : (
            hint && <FieldDescription>{hint}</FieldDescription>
          )}
        </Field>
      )}
    />
  );
}

function BrandsField({ form }: { form: UseFormReturn<ProjectFormValues> }) {
  const [custom, setCustom] = useState("");
  return (
    <Controller
      control={form.control}
      name="facts.brands"
      render={({ field }) => {
        const brands: string[] = field.value ?? [];
        const toggle = (b: string) =>
          field.onChange(brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b]);
        const extra = brands.filter((b) => !SUGGESTED_BRANDS.includes(b));
        const addCustom = () => {
          const v = custom.trim();
          if (v && !brands.includes(v)) field.onChange([...brands, v]);
          setCustom("");
        };
        return (
          <Field>
            <FieldLabel htmlFor="hang-khac" className={LABEL}>
              Hãng thiết bị đã thi công
            </FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Hãng thiết bị">
              {[...SUGGESTED_BRANDS, ...extra].map((b) => (
                <Button
                  key={b}
                  type="button"
                  size="sm"
                  variant={brands.includes(b) ? "default" : "outline"}
                  aria-pressed={brands.includes(b)}
                  onClick={() => toggle(b)}
                  className={FOCUS}
                >
                  {b}
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                id="hang-khac"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Hãng khác, bấm Enter để thêm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustom();
                  }
                }}
                className={cn("min-w-0 flex-1", FOCUS)}
              />
              <Button type="button" variant="secondary" onClick={addCustom} className={FOCUS}>
                Thêm
              </Button>
            </div>
            <FieldDescription>
              Chỉ chọn hãng thực sự có trong công trình. Không ghi &quot;đối tác/đại lý chính hãng&quot; ở bất cứ đâu cho tới khi có giấy tờ.
            </FieldDescription>
          </Field>
        );
      }}
    />
  );
}

/**
 * Nhóm "Thông tin công trình" và "Số liệu công trình": khách hàng, địa điểm, ngày, nhận xét, tỉnh/thành hiện hành,
 * số liệu thật (trống thì không hiện), chủ đầu tư và đồng ý hiện tên. Phần "còn thiếu để xuất bản" do server tính.
 */
export function ProjectFactsPanes({
  form,
  publishGaps,
}: {
  form: UseFormReturn<ProjectFormValues>;
  /** Chỉ nhân viên thấy: còn thiếu gì để xuất bản. */
  publishGaps?: string[];
}) {
  const mobile = useIsMobile();
  const { control } = form;
  const location = useWatch({ control, name: "location" });
  const province = useWatch({ control, name: "facts.province" });
  const clientKind = useWatch({ control, name: "facts.clientKind" });
  const consentAt = useWatch({ control, name: "facts.clientConsentAt" });
  const completedAt = useWatch({ control, name: "completedAt" });
  const categories = useWatch({ control, name: "categories" });
  const condition = projectCondition(categories);
  // Bài cũ ghi tỉnh trước sáp nhập ("Bà Rịa - Vũng Tàu"): gợi ý tỉnh hiện hành, không tự đoán.
  const suggested = location
    ? (currentProvinceFor(location) ?? currentProvinceFor(location.split(",").pop() ?? ""))
    : null;

  return (
    <>
      <Pane
        title="Thông tin công trình"
        description="Tăng độ tin cậy khi hiện công khai, theo chuẩn trang giới thiệu công trình của các nhà thầu lớn."
      >
        <FieldGroup className="gap-5">
          {(
            [
              { name: "clientName", label: "Tên khách hàng", ph: "VD: Anh Minh (Quận 2)" },
              { name: "location", label: "Địa điểm công trình", ph: "VD: Quận 2, TP.HCM" },
            ] as const
          ).map(({ name, label, ph }) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={name} className={LABEL}>
                    {label}
                  </FieldLabel>
                  <Input id={name} {...field} value={field.value ?? ""} placeholder={ph} className={FOCUS} />
                </Field>
              )}
            />
          ))}
          <Controller
            control={control}
            name="completedAt"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="ngay-xong" className={LABEL}>
                  Ngày hoàn thành
                </FieldLabel>
                <Input id="ngay-xong" type="date" {...field} className={cn("w-fit", FOCUS)} />
              </Field>
            )}
          />
          <Controller
            control={control}
            name="testimonialQuote"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="nhan-xet" className={LABEL}>
                  Nhận xét của khách
                </FieldLabel>
                <Input
                  id="nhan-xet"
                  {...field}
                  value={field.value ?? ""}
                  placeholder="VD: Đội thi công chuyên nghiệp, đúng tiến độ"
                  className={FOCUS}
                />
              </Field>
            )}
          />
          <Controller
            control={control}
            name="testimonialAuthor"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="nguoi-nhan-xet" className={LABEL}>
                  Người nhận xét
                </FieldLabel>
                <Input
                  id="nguoi-nhan-xet"
                  {...field}
                  value={field.value ?? ""}
                  placeholder="VD: Anh Minh"
                  className={FOCUS}
                />
              </Field>
            )}
          />
        </FieldGroup>
      </Pane>

      <Pane
        title="Số liệu công trình (SEO và GEO)"
        description="Số liệu thật của công trình. Để trống nếu chưa có hồ sơ: ô trống không hiện ra ngoài và không bao giờ điền số ước chừng."
      >
        {publishGaps && publishGaps.length > 0 && (
          <div role="status" className="rounded-lg bg-muted p-4 text-sm">
            <p>Còn thiếu để xuất bản:</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {publishGaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        )}
        <FieldGroup className="gap-5">
          <Controller
            control={control}
            name="facts.province"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="tinh" className={LABEL}>
                  Tỉnh / thành phố (hiện hành)
                </FieldLabel>
                <FilterSelect
                  id="tinh"
                  label="Tỉnh / thành phố"
                  items={[
                    { value: NONE, label: "Chưa chọn" },
                    ...PROVINCES.map((p) => ({ value: p.name, label: provinceLabel(p.name) })),
                  ]}
                  value={field.value || NONE}
                  onChange={(v) => field.onChange(v === NONE ? "" : v)}
                  mobile={mobile}
                  className="@xl:w-full"
                />
                {fieldState.error ? (
                  <FieldError>{fieldState.error.message}</FieldError>
                ) : suggested && suggested !== province ? (
                  <FieldDescription>
                    Địa điểm cũ &quot;{location}&quot; thuộc{" "}
                    <button
                      type="button"
                      className={cn("underline", FOCUS)}
                      onClick={() => field.onChange(suggested)}
                    >
                      {provinceLabel(suggested)}
                    </button>{" "}
                    (từ 1/7/2025). Bấm để chọn.
                  </FieldDescription>
                ) : (
                  <FieldDescription>34 đơn vị cấp tỉnh từ 1/7/2025, không còn cấp huyện.</FieldDescription>
                )}
              </Field>
            )}
          />
          <Controller
            control={control}
            name="facts.ward"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="xa-phuong" className={LABEL}>
                  Xã / phường (tuỳ chọn)
                </FieldLabel>
                <Input id="xa-phuong" {...field} placeholder="VD: Phường Tân Phú" className={FOCUS} />
              </Field>
            )}
          />
          <Controller
            control={control}
            name="facts.completedPrecision"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="do-chinh-xac" className={LABEL}>
                  Độ chính xác của ngày hoàn thành
                </FieldLabel>
                <FilterSelect
                  id="do-chinh-xac"
                  label="Độ chính xác của ngày hoàn thành"
                  items={PRECISION}
                  value={field.value}
                  onChange={field.onChange}
                  mobile={mobile}
                  className="@xl:w-full"
                />
                <FieldDescription>
                  {completedAt
                    ? "Chỉ biết tháng thì chọn \"tháng/năm\"; ngày 01 chỉ là chỗ giữ."
                    : "Chưa có ngày: giữ \"Chưa rõ\"."}
                </FieldDescription>
              </Field>
            )}
          />
          <div className="flex flex-col gap-1 text-sm">
            <span className={LABEL}>Tình trạng thiết bị</span>
            <span>{condition ? CONDITION_LABEL[condition] : "Chưa chọn thiết bị"}</span>
            <span className="text-muted-foreground">
              Lấy từ phần chọn thiết bị (mỗi dòng gắn mới hoặc đã qua sử dụng), hiện công khai thành nhãn.
            </span>
          </div>

          <BrandsField form={form} />

          <div className="grid grid-cols-1 gap-5 @md:grid-cols-2">
            <NumberFact form={form} name="facts.indoorUnits" label="Số dàn lạnh / cửa gió" hint="Bắt buộc để xuất bản" />
            <NumberFact form={form} name="facts.capacityHp" label="Tổng công suất (HP)" step="0.5" />
            <NumberFact form={form} name="facts.airflowM3h" label="Lưu lượng gió (m³/h)" hint="Hệ khí tươi" />
            <NumberFact form={form} name="facts.areaM2" label="Diện tích (m²)" step="0.5" hint="Chỉ khi có hồ sơ" />
            <NumberFact form={form} name="facts.floors" label="Số tầng" />
            <NumberFact form={form} name="facts.durationDays" label="Thời gian thi công (ngày)" hint="Theo biên bản nghiệm thu" />
            <NumberFact form={form} name="facts.warrantyMonths" label="Bảo hành (tháng)" hint="Tuỳ từng dự án" />
          </div>
        </FieldGroup>
      </Pane>

      <Pane title="Chủ đầu tư" description="Tên khách cá nhân chỉ hiện công khai khi đã đồng ý. Doanh nghiệp luôn hiện.">
        <FieldGroup className="gap-5">
          <Controller
            control={control}
            name="facts.clientKind"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="loai-khach" className={LABEL}>
                  Loại khách hàng
                </FieldLabel>
                <FilterSelect
                  id="loai-khach"
                  label="Loại khách hàng"
                  items={[
                    { value: NONE, label: "Chưa chọn (coi như cá nhân)" },
                    { value: "person", label: "Cá nhân" },
                    { value: "business", label: "Doanh nghiệp" },
                  ]}
                  value={field.value ?? NONE}
                  onChange={(v) => field.onChange(v === NONE ? null : v)}
                  mobile={mobile}
                  className="@xl:w-full"
                />
              </Field>
            )}
          />
          <Field orientation="horizontal" data-disabled={clientKind === "business" || undefined}>
            <Checkbox
              id="dong-y"
              checked={!!consentAt}
              disabled={clientKind === "business"}
              onCheckedChange={(on) =>
                form.setValue("facts.clientConsentAt", on ? new Date().toISOString() : null, {
                  shouldDirty: true,
                })
              }
              className={FOCUS}
            />
            <FieldLabel htmlFor="dong-y" className="font-normal">
              Khách cá nhân đã đồng ý ghi tên (Zalo hoặc văn bản)
            </FieldLabel>
          </Field>
          <Controller
            control={control}
            name="facts.clientConsentNote"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="ghi-chu-dong-y" className={LABEL}>
                  Ghi chú đồng ý
                </FieldLabel>
                <Input
                  id="ghi-chu-dong-y"
                  {...field}
                  disabled={clientKind === "business"}
                  placeholder="Ngày, kênh xác nhận"
                  className={FOCUS}
                />
                <FieldDescription>Chỉ nhân viên thấy.</FieldDescription>
              </Field>
            )}
          />
        </FieldGroup>
      </Pane>
    </>
  );
}
