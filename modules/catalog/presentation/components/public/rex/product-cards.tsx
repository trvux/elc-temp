import Image from "next/image"
import Link from "next/link"

export function ProductCards({ items }: { items: { id: string; slug: string; name: string; image: string | null; price: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <Link href={`/san-pham/${item.slug}`} prefetch={false} className="group flex flex-col gap-2">
            <span className="relative block aspect-4/3 overflow-hidden rounded-lg bg-white">
              {item.image && <Image src={item.image} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-contain" />}
            </span>
            <span className="text-sm group-hover:underline">{item.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{item.price}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
