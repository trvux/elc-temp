// Bề mặt nổi (ADR-0013, rules/interaction-motion.md): ba bậc bóng nhiều lớp và viền có hướng sáng (.edge), học cơ chế từ mã Rex.
// Khối phẳng (Pane, thẻ) KHÔNG dùng cái này; chỉ thứ nằm TRÊN mặt trang: ô tìm, khối mã nổi, nút nổi, hộp nổi.
// level: surface (thấp) · lift (nút/biểu tượng nổi) · float (lớp nổi lớn). edge: viền 1px gradient trên/dưới thay cho viền đơn màu.
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

const surface = cva("min-w-0 rounded-md bg-(--surface) text-foreground", {
  variants: {
    level: { surface: "shadow-surface", lift: "shadow-lift", float: "shadow-float" },
    edge: { true: "edge", false: "" },
    pad: { none: "", default: "p-4", roomy: "p-6" },
  },
  defaultVariants: { level: "surface", edge: true, pad: "default" },
})

type Props = Omit<ComponentProps<"div">, "className"> & VariantProps<typeof surface>

export function Surface({ level, edge, pad, ...rest }: Props) {
  return <div data-surface={level ?? "surface"} className={surface({ level, edge, pad })} {...rest} />
}
