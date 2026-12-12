"use client"

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { ArrowRight, Star } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm, useWatch, type Resolver } from "react-hook-form"
import { toast } from "sonner"

import { createReviewSchema, type Review, type ReviewAggregate } from "@/modules/review/domain"
import { createReviewAction } from "@/modules/review/presentation/actions"
import { SidePanel } from "@/shared/components/rex/patterns/side-panel"
import { Button } from "@/shared/components/rex/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/components/rex/ui/field"
import { Input } from "@/shared/components/rex/ui/input"
import { Textarea } from "@/shared/components/rex/ui/textarea"
import { cn } from "@/shared/lib/utils"

type Values = { rating: number; reviewerName: string; reviewerPhone: string; comment: string; website: string }

function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} trên 5 sao`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={cn("size-4", n <= Math.round(value) && "fill-current")} />)}
    </span>
  )
}

export function Reviews({ productId, productName, reviews, aggregate }: { productId: string; productName: string; reviews: Review[]; aggregate: ReviewAggregate }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-start gap-4">
      {aggregate.count > 0 && (
        <p className="flex items-center gap-2 text-sm"><Stars value={aggregate.average} /> {aggregate.average.toFixed(1)} <span className="text-muted-foreground">({aggregate.count} đánh giá)</span></p>
      )}
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có đánh giá nào.</p>
      ) : (
        <ul className="w-full">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 py-4">
              <p className="flex justify-between gap-2 text-sm"><span>{r.reviewerName}</span><time dateTime={r.createdAt} className="text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("vi-VN")}</time></p>
              <Stars value={r.rating} />
              <p className="text-sm whitespace-pre-line wrap-anywhere text-muted-foreground">{r.comment}</p>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="link" className="px-0 has-data-[icon=inline-end]:pr-0" onClick={() => setOpen(true)}>Viết đánh giá<ArrowRight aria-hidden data-icon="inline-end" /></Button>
      <SidePanel open={open} onOpenChange={setOpen} title="Đánh giá sản phẩm" description={productName}>
        <ReviewForm productId={productId} onDone={() => setOpen(false)} />
      </SidePanel>
    </div>
  )
}

function ReviewForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const router = useRouter()
  const form = useForm<Values>({
    resolver: standardSchemaResolver(createReviewSchema) as unknown as Resolver<Values>,
    defaultValues: { rating: 0, reviewerName: "", reviewerPhone: "", comment: "", website: "" },
  })
  const rating = useWatch({ control: form.control, name: "rating" })
  const { errors, isSubmitting } = form.formState
  const submit = form.handleSubmit(async (values) => {
    try {
      const res = await createReviewAction({ ...values, entityType: "product", entityId: productId })
      if (res.error) return void toast.error(res.error)
      toast.success("Cảm ơn bạn đã đánh giá!")
      onDone()
      router.refresh()
    } catch {
      toast.error("Đã có lỗi xảy ra, vui lòng thử lại.")
    }
  })

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel>Số sao</FieldLabel>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Button key={n} type="button" size="icon-lg" variant="ghost" aria-label={`${n} sao`} aria-pressed={rating === n} onClick={() => form.setValue("rating", n, { shouldValidate: true })}>
                <Star aria-hidden className={cn("size-5", n <= rating && "fill-current")} />
              </Button>
            ))}
          </div>
          <FieldError errors={[errors.rating]} />
        </Field>
        <Field><FieldLabel htmlFor="rv-name">Họ tên</FieldLabel><Input id="rv-name" autoComplete="name" {...form.register("reviewerName")} /><FieldError errors={[errors.reviewerName]} /></Field>
        <Field><FieldLabel htmlFor="rv-phone">Số điện thoại</FieldLabel><Input id="rv-phone" type="tel" autoComplete="tel" {...form.register("reviewerPhone")} /><FieldError errors={[errors.reviewerPhone]} /></Field>
        <Field><FieldLabel htmlFor="rv-comment">Nội dung</FieldLabel><Textarea id="rv-comment" rows={4} {...form.register("comment")} /><FieldError errors={[errors.comment]} /></Field>
        {/* bẫy bot: người thật không thấy ô này */}
        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" {...form.register("website")} />
        <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Đang gửi..." : "Gửi đánh giá"}</Button>
      </FieldGroup>
    </form>
  )
}
