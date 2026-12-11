// Nút ☰ của menu điện thoại: hai vạch nét 1,5; `x` thì xoay ±45° thành X tại chỗ (.burger trong globals.css, --dur-sheet --ease-sheet; rules/interaction-motion.md mục 3).
export function Burger({ x }: { x?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="burger size-6" data-x={x ? "" : undefined} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <line x1="5" y1="8.5" x2="19" y2="8.5" />
      <line x1="5" y1="15.5" x2="19" y2="15.5" />
    </svg>
  )
}
