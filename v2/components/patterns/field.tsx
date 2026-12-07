// Một ô nhập đầy đủ: nhãn + ô + gợi ý/lỗi, nối đúng aria. Trang không tự ghép label/Input/FieldMessage.
import type { ComponentProps } from "react"
import { FieldMessage } from "@/components/patterns/states"
import { Input } from "@/components/ui/input"

type Props = Omit<ComponentProps<typeof Input>, "id" | "aria-describedby" | "aria-invalid"> & { id: string; label: string; hint?: string; error?: string }

export function Field({ id, label, hint, error, ...input }: Props) {
  const msgId = `${id}-msg`
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm">{label}</label>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? msgId : undefined} {...input} />
      {error ? <FieldMessage id={msgId} kind="error">{error}</FieldMessage> : hint ? <FieldMessage id={msgId}>{hint}</FieldMessage> : null}
    </div>
  )
}
