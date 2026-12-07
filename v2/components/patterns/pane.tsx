// Nguồn duy nhất cho "một khối" của site. Trang KHÔNG được tự dựng khối bằng Card + className.
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "cn"

const pane = cva("min-w-0 gap-0 rounded-lg", {
  variants: {
    pad: { default: "p-6 md:p-8 lg:p-16", compact: "p-4 md:p-8 lg:p-16" },
    tone: { default: "", inverse: "inverse" },
    height: { auto: "", screen: "md:min-h-svh" },
  },
  defaultVariants: { pad: "default", tone: "default", height: "auto" },
})

type Props = Omit<ComponentProps<typeof Card>, "as"> & VariantProps<typeof pane> & { as?: "section" | "article" | "aside" | "div" }

export function Pane({ as = "section", pad, tone, height, className, ...props }: Props) {
  return <Card as={as} className={cn(pane({ pad, tone, height }), className)} {...props} />
}
