"use client";

import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, type FieldErrors, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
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
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Switch } from "@/shared/components/rex/ui/switch";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import {
  linesFor,
  type StatusActionKind,
  statusActions,
  statusNote,
} from "../../application/productEdit";
import { comboIssues, optionIssues } from "../../application/productOptions";
import {
  applyDerivedDiscount,
  componentIssues,
  normalizeDefault,
  variantIssues,
} from "../../application/productVariants";
import { PRODUCT_STATUS } from "../../domain/constants";
import type { ProductWithRelations } from "../../domain/types";
import {
  approveProductAction,
  archiveProductAction,
  deleteProductAction,
  rejectProductAction,
  submitProductForReviewAction,
  unarchiveProductAction,
} from "../actions";
import { useProductForm } from "../hooks/useProductForm";
import { ProductStatusBadge } from "./product-status-badge";
import { cleanHighlights } from "../../application/productContent";
import { normalizeImages } from "../../application/productImages";
import { saveNote } from "../../application/productSaveNote";
import { ProductFaqPane } from "@/modules/faq/presentation/components/product-faq-pane";
import { ProductContentPane } from "./product-content-pane";
import { ProductImagesPane } from "./product-images-pane";
import { ProductSeoPane } from "./product-seo-pane";
import { ProductSpecsPane } from "./product-specs-pane";
import { ProductVariantsPane } from "./product-variants-pane";
import {
  attributeIssues,
  pruneAttributeValues,
  type AttrDef,
} from "../../application/productAttributes";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const NO_LINE = "none";

type Option = { value: string; label: string };
type Line = {
  id: string;
  brandId: string;
  categoryId?: string | null;
  name: string;
  tierRank: number;
};

/** Nhóm của trang, theo thứ tự việc. Lát sau thêm dần (biến thể, thông số, ảnh, mô tả, SEO). */
const SECTIONS = [
  { id: "thong-tin-chinh", label: "Thông tin chính" },
  { id: "gia-va-bien-the", label: "Giá và biến thể" },
  { id: "thong-so", label: "Thông số" },
  { id: "anh", label: "Ảnh" },
  { id: "mo-ta", label: "Mô tả" },
  { id: "diem-noi-bat", label: "Điểm nổi bật" },
  { id: "seo", label: "SEO" },
  { id: "faq", label: "Câu hỏi" },
];

const TRANSITION: Record<
  Exclude<StatusActionKind, "reject">,
  (id: string) => ReturnType<typeof approveProductAction>
> = {
  submit: submitProductForReviewAction,
  approve: approveProductAction,
  archive: archiveProductAction,
  unarchive: unarchiveProductAction,
};
const DONE: Record<StatusActionKind, string> = {
  submit: "Đã gửi duyệt.",
  approve: "Đã duyệt, sản phẩm đang hiện trên website.",
  reject: "Đã trả về nháp kèm lý do.",
  archive: "Đã ngừng bán.",
  unarchive: "Đã mở bán lại.",
};

/** Lỗi đầu tiên (kể cả ở nhóm chưa hiện trên trang) để báo nhân viên vì sao chưa lưu. */
function firstError(errors: FieldErrors): string | null {
  for (const value of Object.values(errors)) {
    if (!value) continue;
    if (typeof value.message === "string" && value.message)
      return value.message;
    const nested = firstError(value as FieldErrors);
    if (nested) return nested;
  }
  return null;
}

/**
 * Trang sửa sản phẩm (khuôn Biểu mẫu chi tiết): một trang cuộn, mỗi nhóm một Pane theo thứ tự
 * việc. Máy tính: cột phải dính (trạng thái, nút đổi trạng thái theo quyền, Lưu, mục lục).
 * Điện thoại: một cột, trạng thái ở đầu, thanh Lưu dính dưới.
 * Form giữ đủ mọi trường của sản phẩm (kể cả nhóm chưa dựng) nên Lưu không làm mất dữ liệu.
 */
export function ProductEditor({
  product,
  role,
  canDelete,
  categories,
  brands,
  lines,
  definitions,
}: {
  definitions: AttrDef[];
  product: ProductWithRelations;
  role: string;
  canDelete: boolean;
  categories: Option[];
  brands: Option[];
  lines: Line[];
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [pending, startPending] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const [specChecked, setSpecChecked] = useState(false);

  // Lưu xong: trang tải lại sản phẩm, `key` theo updatedAt dựng lại form với dữ liệu mới.
  const {
    form,
    saveMutation,
    variantsFields,
    appendVariant,
    removeVariant,
    optionsFields,
    appendOption,
    removeOption,
  } = useProductForm(product, () => router.refresh());
  const { control, formState, handleSubmit, reset, setValue } = form;
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || pending;

  const watchedSpecs = useWatch({ control, name: "attributeValues" });
  const watchedCategory = useWatch({ control, name: "categoryId" });
  // Sau lần Lưu bị chặn mới hiện lỗi thông số; từ đó lỗi tự tính lại mỗi khi giá trị đổi.
  const specErrors = specChecked
    ? attributeIssues(definitions, watchedCategory ?? "", watchedSpecs ?? [])
    : {};
  const brandId = useWatch({ control, name: "brandId" });
  const categoryId = useWatch({ control, name: "categoryId" });
  const lineItems = [
    { value: NO_LINE, label: "Không thuộc dòng nào" },
    ...linesFor(lines, brandId, categoryId).map((l) => ({
      value: l.id,
      label: l.name,
    })),
  ];

  const save = handleSubmit(
    (values) => {
      // Luật chéo giữa các biến thể (trùng MPN/SKU, giá bán cao hơn giá gốc) mà schema từng ô không thấy.
      const specIssues = attributeIssues(
        definitions,
        values.categoryId,
        values.attributeValues ?? [],
      );
      if (Object.keys(specIssues).length > 0) {
        setSpecChecked(true);
        document.getElementById("thong-so")?.scrollIntoView({ block: "start" });
        return void toast.error(
          `Chưa lưu được: ${Object.values(specIssues)[0]}.`,
        );
      }
      const optIssues = optionIssues(values.options ?? []);
      if (optIssues.length > 0) {
        optIssues.forEach((o, n) =>
          form.setError(
            o.value === undefined
              ? `options.${o.option}.name`
              : `options.${o.option}.values.${o.value}`,
            { type: "manual", message: o.message },
            { shouldFocus: n === 0 },
          ),
        );
        return void toast.error(`Chưa lưu được: ${optIssues[0].message}.`);
      }
      const cross = [
        ...comboIssues(values.options ?? [], values.variants).map((c) => ({
          ...c,
          field: "optionSelections" as const,
        })),
        ...componentIssues(values.variants).map((c) => ({
          ...c,
          field: "components" as const,
        })),
      ];
      if (cross.length > 0) {
        cross.forEach((c, n) =>
          form.setError(
            `variants.${c.index}.${c.field}`,
            { type: "manual", message: c.message },
            { shouldFocus: n === 0 },
          ),
        );
        return void toast.error(
          `Chưa lưu được: biến thể ${cross[0].index + 1}: ${cross[0].message}.`,
        );
      }
      const issues = variantIssues(values.variants);
      if (issues.length > 0) {
        issues.forEach((i) =>
          form.setError(
            `variants.${i.index}.${i.field}`,
            { type: "manual", message: i.message },
            { shouldFocus: i === issues[0] },
          ),
        );
        return void toast.error(`Chưa lưu được: ${issues[0].message}.`);
      }
      const flags = normalizeDefault(values.variants);
      saveMutation.mutate({
        ...values,
        attributeValues: pruneAttributeValues(
          definitions,
          values.categoryId,
          values.attributeValues ?? [],
        ),
        images: normalizeImages(values.images ?? []),
        highlights: cleanHighlights(values.highlights),
        variants: applyDerivedDiscount(values.variants).map((v, i) => ({
          ...v,
          isDefault: flags[i],
        })),
      });
    },
    (errors) =>
      toast.error(
        `Chưa lưu được: ${firstError(errors) ?? "còn ô chưa hợp lệ"}.`,
      ),
  );

  function run(kind: StatusActionKind) {
    if (kind === "reject") return setRejecting(true);
    if (kind === "archive") return setConfirm("archive");
    startPending(async () => {
      const res = await TRANSITION[kind](product.id);
      if (res.error) return void toast.error(res.error);
      toast.success(DONE[kind]);
      router.refresh();
    });
  }

  function reject() {
    startPending(async () => {
      const res = await rejectProductAction(product.id, reason.trim());
      if (res.error) return void toast.error(res.error);
      setRejecting(false);
      toast.success(DONE.reject);
      router.refresh();
    });
  }

  function archive() {
    startPending(async () => {
      const res = await archiveProductAction(product.id);
      if (res.error) return void toast.error(res.error);
      setConfirm(null);
      toast.success(DONE.archive);
      router.refresh();
    });
  }

  function remove() {
    startPending(async () => {
      const res = await deleteProductAction(product.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá sản phẩm.");
      router.push("/admin/products");
    });
  }

  const actions = statusActions(product.status, role);
  const published = product.status === PRODUCT_STATUS.PUBLISHED;

  const saveButtons = (
    <>
      <Button
        variant="secondary"
        onClick={() => reset()}
        disabled={!dirty || busy}
        className={cn("flex-1 lg:flex-none", FOCUS)}
      >
        Bỏ thay đổi
      </Button>
      <Button
        onClick={save}
        disabled={!dirty || busy}
        className={cn("flex-1", FOCUS)}
      >
        {saving ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </>
  );

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/products"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-3 w-fit",
            FOCUS,
          )}
        >
          <ArrowLeftIcon aria-hidden />
          Sản phẩm
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {product.name}
        </h1>
        {/* Điện thoại: khối Trạng thái ở cuối trang nên báo trạng thái ngay dưới tên. */}
        <div className="lg:hidden">
          <ProductStatusBadge status={product.status} />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <form
            onSubmit={save}
            noValidate
            className="flex min-w-0 flex-col gap-1.5"
          >
            <div id="thong-tin-chinh" className="scroll-mt-3">
              <Pane
                title="Thông tin chính"
                description="Tên, nhóm hàng và vị trí trên website."
              >
                <FieldGroup className="gap-5">
                  <Controller
                    control={control}
                    name="name"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid || undefined}>
                        <FieldLabel htmlFor="ten" className={LABEL}>
                          Tên sản phẩm
                        </FieldLabel>
                        <Input
                          id="ten"
                          {...field}
                          maxLength={200}
                          className={FOCUS}
                          aria-invalid={fieldState.invalid || undefined}
                        />
                        {fieldState.error ? (
                          <FieldError>{fieldState.error.message}</FieldError>
                        ) : (
                          <FieldDescription>
                            Theo chuẩn đặt tên: loại máy, hãng, công suất, mã
                            model.
                            {published && " Đổi tên không đổi đường dẫn."}
                          </FieldDescription>
                        )}
                      </Field>
                    )}
                  />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Controller
                      control={control}
                      name="categoryId"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel htmlFor="danh-muc" className={LABEL}>
                            Danh mục
                          </FieldLabel>
                          <FilterSelect
                            id="danh-muc"
                            label="Danh mục"
                            items={categories}
                            value={field.value}
                            onChange={(v) => {
                              field.onChange(v);
                              keepLine(v, brandId);
                            }}
                            mobile={mobile}
                            className={cn("@xl:w-full", FOCUS)}
                          />
                          {fieldState.error && (
                            <FieldError>Chọn danh mục.</FieldError>
                          )}
                        </Field>
                      )}
                    />
                    <Controller
                      control={control}
                      name="brandId"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel htmlFor="hang" className={LABEL}>
                            Hãng
                          </FieldLabel>
                          <FilterSelect
                            id="hang"
                            label="Hãng"
                            items={brands}
                            value={field.value}
                            onChange={(v) => {
                              field.onChange(v);
                              keepLine(categoryId, v);
                            }}
                            mobile={mobile}
                            className={cn("@xl:w-full", FOCUS)}
                          />
                          {fieldState.error && (
                            <FieldError>Chọn hãng.</FieldError>
                          )}
                        </Field>
                      )}
                    />
                  </div>
                  <Controller
                    control={control}
                    name="productLineId"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="dong" className={LABEL}>
                          Dòng sản phẩm
                        </FieldLabel>
                        <FilterSelect
                          id="dong"
                          label="Dòng sản phẩm"
                          items={lineItems}
                          value={field.value ?? NO_LINE}
                          onChange={(v) =>
                            field.onChange(v === NO_LINE ? null : v)
                          }
                          mobile={mobile}
                          className={cn("@xl:w-full", FOCUS)}
                        />
                        <FieldDescription>
                          Chỉ hiện dòng của hãng và danh mục đã chọn. Dùng để so
                          sánh các bậc trong cùng hãng.
                        </FieldDescription>
                      </Field>
                    )}
                  />
                  <Controller
                    control={control}
                    name="isFeatured"
                    render={({ field }) => (
                      <Field orientation="horizontal">
                        <FieldContent>
                          <FieldLabel htmlFor="noi-bat" className="font-normal">
                            Sản phẩm nổi bật
                          </FieldLabel>
                          <FieldDescription>
                            Được ưu tiên ở các khối nổi bật trên website.
                          </FieldDescription>
                        </FieldContent>
                        <Switch
                          id="noi-bat"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className={FOCUS}
                        />
                      </Field>
                    )}
                  />
                </FieldGroup>
              </Pane>
            </div>
            <ProductVariantsPane
              form={form}
              array={{
                fields: variantsFields,
                append: appendVariant,
                remove: removeVariant,
              }}
              optionsArray={{
                fields: optionsFields,
                append: appendOption,
                remove: removeOption,
              }}
              mobile={mobile}
            />
            <ProductSpecsPane
              form={form}
              definitions={definitions}
              errors={specErrors}
              mobile={mobile}
            />
            <ProductImagesPane form={form} />
            <ProductContentPane form={form} />
            <ProductSeoPane form={form} />
          </form>
          <ProductFaqPane productId={product.id} canDelete={canDelete} />
        </div>
        {/* Cột phải dính (máy tính) / sau form (điện thoại): sửa xong mới gửi duyệt. Đứng sau form trong DOM để Tab đi form trước. */}
        <aside
          aria-label="Trạng thái và lưu"
          className="flex min-w-0 flex-col gap-1.5 lg:sticky lg:top-3 lg:w-72 lg:shrink-0"
        >
          <Pane
            title="Trạng thái"
            action={<ProductStatusBadge status={product.status} />}
          >
            <p className="text-sm text-muted-foreground">
              {statusNote(product.status)}
            </p>
            {/* Go giữ lý do tới khi được duyệt: nháp thì người sửa đọc, chờ duyệt thì người duyệt thấy lần trước trả về vì sao. */}
            {(product.status === PRODUCT_STATUS.DRAFT ||
              product.status === PRODUCT_STATUS.PROPOSED) &&
              product.rejectionReason && (
                <div className="flex flex-col gap-1 rounded-lg bg-muted p-3 text-sm">
                  <span className="font-medium">
                    {product.status === PRODUCT_STATUS.DRAFT
                      ? "Lý do bị trả về"
                      : "Lần trước bị trả về vì"}
                  </span>
                  <p className="text-pretty [overflow-wrap:anywhere]">
                    {product.rejectionReason}
                  </p>
                </div>
              )}
            {published && (
              <a
                href={`/san-pham/${product.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: "secondary" }),
                  "w-full",
                  FOCUS,
                )}
              >
                <ExternalLinkIcon aria-hidden />
                Xem trên website
              </a>
            )}
            {actions.length > 0 && (
              <div className="flex flex-col gap-2">
                {actions.map((a) => (
                  <Button
                    key={a.kind}
                    variant={a.primary ? "default" : "secondary"}
                    onClick={() => run(a.kind)}
                    disabled={dirty || busy}
                    className={cn("w-full", FOCUS)}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                onClick={() => setConfirm("delete")}
                disabled={busy}
                className={cn(
                  "w-full text-destructive hover:text-destructive",
                  FOCUS,
                )}
              >
                Xoá sản phẩm
              </Button>
            )}
          </Pane>

          <div className="hidden flex-col gap-4 rounded-xl bg-card p-6 lg:flex">
            {/* Giữ sẵn 3 dòng (câu dài nhất) để nút Lưu không nhảy khi vừa sửa. */}
            <p className="min-h-15 text-sm text-muted-foreground" aria-live="polite">
              {saveNote(dirty, product.status)}
            </p>
            <div className="flex gap-2">{saveButtons}</div>
            {SECTIONS.length > 1 && (
              <nav
                aria-label="Trên trang này"
                className="flex flex-col gap-1 text-sm"
              >
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className={cn(
                      "py-0.5 text-muted-foreground hover:text-foreground",
                      FOCUS,
                    )}
                  >
                    {s.label}
                  </a>
                ))}
              </nav>
            )}
          </div>
        </aside>
      </div>

      {/* Điện thoại: thanh Lưu dính dưới, luôn ở đó (không nhảy bố cục khi vừa sửa). */}
      <div className="sticky bottom-0 z-10 -mx-1.5 -mb-1.5 flex flex-col gap-2 bg-background p-3 lg:hidden">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {saveNote(dirty, product.status)}
        </p>
        <div className="flex gap-2">{saveButtons}</div>
      </div>

      <AlertDialog open={rejecting} onOpenChange={setRejecting}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Trả “{product.name}” về nháp?</AlertDialogTitle>
            <AlertDialogDescription>
              Người gửi sẽ thấy lý do này ở đầu trang sửa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field>
            <FieldLabel htmlFor="ly-do" className={LABEL}>
              Cần sửa gì
            </FieldLabel>
            <Textarea
              id="ly-do"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className={FOCUS}
            />
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Thôi
            </AlertDialogCancel>
            <Button
              onClick={reject}
              disabled={!reason.trim() || pending}
              className={FOCUS}
            >
              {pending ? "Đang gửi…" : "Trả về nháp"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "delete"
                ? `Xoá “${product.name}”?`
                : `Ngừng bán “${product.name}”?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "delete"
                ? "Sản phẩm biến mất khỏi website và danh sách. Muốn thôi bán mà giữ đường dẫn thì chọn Ngừng bán."
                : "Sản phẩm rời danh sách bán; đường dẫn vẫn mở cho khách đã lưu. Có thể mở bán lại."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={confirm === "delete" ? remove : archive}
              disabled={pending}
              className={FOCUS}
            >
              {pending
                ? "Đang làm…"
                : confirm === "delete"
                  ? "Xoá sản phẩm"
                  : "Ngừng bán"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  /** Đổi hãng/danh mục mà dòng đang chọn không còn hợp thì bỏ dòng (tránh lưu dòng của hãng khác). */
  function keepLine(nextCategory: string, nextBrand: string) {
    const current = form.getValues("productLineId");
    if (
      current &&
      !linesFor(lines, nextBrand, nextCategory).some((l) => l.id === current)
    ) {
      setValue("productLineId", null, { shouldDirty: true });
    }
  }
}
