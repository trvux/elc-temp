"use client"

// Khách tìm theo mã model (121/308 lượt tìm Google), nên mã nằm ngay dưới tên và chép được (elc-temp#115).
import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/shared/components/rex/ui/button"

export function ModelCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <p className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-sm wrap-anywhere">{code}</span>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={copied ? "Đã sao chép mã model" : "Sao chép mã model"}
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => toast.error("Không sao chép được, hãy bôi chọn mã rồi chép."))}>
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
    </p>
  )
}
