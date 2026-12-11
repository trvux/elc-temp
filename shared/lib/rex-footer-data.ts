// Dữ liệu chân trang của khung public mới (elc-temp#115): cùng nguồn với chân trang cũ (nhóm sản phẩm, loại dự án có dự án, trang thông tin, liên hệ, chi nhánh), chỉ đổi hình dạng.
import type { FooterColumn } from "@/shared/components/rex/patterns/site-footer"

type Slugged = { slug: string; name?: string; title?: string }
type ContactLike = { type: string; label: string | null; value: string; href: string; isActive?: boolean }
type BranchLike = { name: string; address: string }

const SOCIAL = ["facebook", "zalo", "messenger", "youtube", "tiktok"]
const isLegal = (p: Slugged) => p.slug.startsWith("chinh-sach-")
const text = (x: Slugged) => x.name ?? x.title ?? x.slug

export function buildFooterData({
  groups = [],
  projectTypes = [],
  pages = [],
  contacts = [],
  branches = [],
}: {
  groups?: Slugged[]
  projectTypes?: Slugged[]
  pages?: Slugged[]
  contacts?: ContactLike[]
  branches?: BranchLike[]
}) {
  const columns: FooterColumn[] = []
  if (groups.length) columns.push({ title: "Sản phẩm", links: groups.map((g) => [text(g), `/san-pham/${g.slug}`] as [string, string]) })
  const dich: [string, string][] = [["Dịch vụ", "/dich-vu"]]
  if (projectTypes.length) dich.push(...projectTypes.map((t) => [text(t), `/du-an/${t.slug}`] as [string, string]))
  columns.push({ title: "Dịch vụ, dự án", links: dich })
  const company = pages.filter((p) => !isLegal(p))
  columns.push({ title: "Công ty", links: [["Tin tức", "/tin-tuc"], ["Giới thiệu", "/thong-tin"], ...company.map((p) => [text(p), `/${p.slug}`] as [string, string])] })
  const legal = pages.filter(isLegal)
  if (legal.length) columns.push({ title: "Pháp lý", links: legal.map((p) => [text(p), `/${p.slug}`] as [string, string]) })
  // Liên hệ: số gọi, thư, và mạng xã hội đang bật; thứ tự theo cấu hình.
  const contact = contacts
    .filter((c) => c.isActive !== false && (SOCIAL.includes(c.type) || c.type === "phone" || c.type === "email"))
    .map((c) => ({ label: c.label || c.value, href: c.href }))
  return { columns, contact, branches: branches.map((b) => ({ name: b.name, address: b.address })) }
}
