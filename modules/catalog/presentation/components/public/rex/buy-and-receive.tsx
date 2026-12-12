// Mức 2 của IA (elc-temp#115): điều khách cần biết trước khi nhắn. Nội dung theo chủ dự án trả lời ngày 12/12;
// bảo hành và đổi trả là của từng hãng nên tên hãng lấy từ dữ liệu.
import { BadgeCheck, RotateCcw, Truck, Wrench } from "lucide-react"

import { Pane } from "@/shared/components/rex/patterns/pane"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/shared/components/rex/ui/item"

export function BuyAndReceive({ brand }: { brand?: { name?: string | null; warrantyPolicy?: string | null } | null }) {
  const maker = brand?.name ? `hãng ${brand.name}` : "hãng"
  const rows = [
    { icon: Wrench, title: "Công lắp đặt", text: "Chưa gồm trong giá. ELC khảo sát rồi báo." },
    { icon: Truck, title: "Giao hàng", text: "Miễn phí khu vực gần ELC trong TP.HCM. Nơi xa hơn tính phí theo khu vực." },
    { icon: BadgeCheck, title: "Bảo hành", text: [`Theo thời hạn và điều kiện của ${maker}.`, brand?.warrantyPolicy?.trim()].filter(Boolean).join(" ") },
    { icon: RotateCcw, title: "Đổi trả", text: `ELC tiếp nhận và chuyển hãng kiểm tra. Hãng quyết định theo điều kiện của ${maker}.` },
  ]
  return (
    <div data-pane="mua-nhan-may" className="grid min-w-0">
      <Pane title="Mua và nhận máy">
        <ItemGroup className="grid gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
          {rows.map(({ icon: Icon, title, text }) => (
            <Item key={title} role="listitem" className="items-start border-0 p-0">
              <ItemMedia variant="icon"><Icon aria-hidden /></ItemMedia>
              <ItemContent>
                <ItemTitle className="font-normal">{title}</ItemTitle>
                <ItemDescription className="line-clamp-none">{text}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </Pane>
    </div>
  )
}
