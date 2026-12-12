"use client"

import Image from "next/image"
import { useState } from "react"

import { cn } from "@/shared/lib/utils"

export function ProductGallery({ images, alt }: { images: { url: string; alt?: string | null }[]; alt: string }) {
  const [index, setIndex] = useState(0)
  const current = images[index] ?? images[0]
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-white lg:aspect-4/3">
        {current ? (
          <Image src={current.url} alt={current.alt || alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
        ) : (
          <p className="grid size-full place-items-center text-sm text-muted-foreground">Chưa có ảnh</p>
        )}
      </div>
      {images.length > 1 && (
        <ul aria-label="Ảnh sản phẩm" className="flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <li key={image.url} className="shrink-0">
              <button type="button" aria-label={`Ảnh ${i + 1} trên ${images.length}`} aria-pressed={i === index} onClick={() => setIndex(i)}
                className={cn("relative block h-12 w-16 overflow-hidden rounded-md border bg-white", i === index && "border-foreground")}>
                <Image src={image.url} alt="" fill sizes="64px" className="object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
