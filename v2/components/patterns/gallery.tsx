"use client"
// Thư viện ảnh sản phẩm: một ảnh chính (khung cố định, không nhảy bố cục) và hàng ảnh nhỏ để đổi ảnh chính.
// Ảnh nhỏ là nút (aria-pressed, có nhãn); ảnh chính là Media nên ảnh lỗi vẫn giữ khung.
import { useState } from "react"
import { Media } from "@/components/patterns/media"

export type GalleryImage = { src: string; alt: string }

export function Gallery({ images, width = 800, height = 600 }: { images: GalleryImage[]; width?: number; height?: number }) {
  const [i, setI] = useState(0)
  const cur = images[i] ?? images[0]
  if (!cur) return null
  return (
    <div className="grid min-w-0 gap-2">
      <Media key={cur.src + i} src={cur.src} alt={cur.alt} width={width} height={height} aspect="photo" priority={i === 0} />
      {images.length > 1 ? (
        <ul className="grid grid-cols-5 gap-2">
          {images.map((im, n) => (
            <li key={n}>
              <button type="button" onClick={() => setI(n)} aria-pressed={n === i} aria-label={`Xem ảnh ${n + 1} trên ${images.length}`} className="block min-h-6 w-full overflow-hidden rounded-md ring-2 ring-transparent aria-pressed:ring-foreground">
                <Media src={im.src} alt="" width={160} height={120} aspect="square" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
