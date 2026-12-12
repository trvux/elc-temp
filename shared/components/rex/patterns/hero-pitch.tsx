import { ArrowUp, type LucideIcon } from "lucide-react";
import Image from "next/image";
import NextLink from "next/link";

type Action = { label: string; href: string };

/**
 * Pane chữ của hero (Rex: biểu tượng, tiêu đề hai tông, hai nút, hàng icon). Kích thước theo `.hero-pitch` trong rex.css (ADR-0015).
 * Hàng icon là liên kết có tên (aria-label), mỗi icon dẫn tới một hệ thống ELC làm.
 */
export function HeroPitch({ title, lead, primary, secondary, systems }: { title: string; lead: string; primary: Action; secondary: Action; systems: (Action & { icon: LucideIcon })[] }) {
  return (
    <section aria-labelledby="hero-title" className="hero-pitch min-w-0 rounded-[14px] bg-pane">
      <Image src="/logo/elc-mark.svg" alt="" width={64} height={64} unoptimized priority className="hero-pitch__mark" />
      <h1 id="hero-title" className="hero-pitch__title text-hero font-normal text-balance">
        {title} <span className="hero-pitch__lead">{lead}</span>
      </h1>
      <div className="hero-pitch__cta">
        <NextLink href={primary.href} prefetch={false} className="hero-pitch__btn hero-pitch__btn--primary"><ArrowUp aria-hidden />{primary.label}</NextLink>
        <NextLink href={secondary.href} className="hero-pitch__btn hero-pitch__btn--secondary">{secondary.label}</NextLink>
      </div>
      <ul aria-label="Hệ thống ELC thi công" className="hero-pitch__systems">
        {systems.map(({ label, href, icon: Icon }) => (
          <li key={label}><NextLink href={href} aria-label={label} title={label}><Icon aria-hidden strokeWidth={1.75} /></NextLink></li>
        ))}
      </ul>
    </section>
  );
}
