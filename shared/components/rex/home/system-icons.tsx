// Hai hình động của ô 07 (elc-temp#115), học cơ chế local-card của /rex: nét 1px mảnh, một phần tô gradient chạy lặp. Hình của ELC, kể đúng nội dung:
// VRV = một dàn nóng (trên) lần lượt "bật" từng phòng; cấp khí tươi = luồng gió đi vào theo ba đường. Màu lấy từ token biểu đồ và cam nhấn, chuyển động CSS trong rex.css (.sys-icon), đứng yên khi giảm chuyển động.
const Gradient = ({ id }: { id: string }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="4" y1="52" x2="52" y2="4">
    <stop offset="0" stopColor="var(--chart-3)" />
    <stop offset="0.35" stopColor="var(--chart-5)" />
    <stop offset="0.7" stopColor="var(--accent-orange)" />
    <stop offset="1" stopColor="var(--chart-4)" />
  </linearGradient>
);

const ROOMS = [4, 22, 40];

export function VrvIcon() {
  return (
    <svg className="sys-icon sys-icon--vrv" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
      <defs><Gradient id="sys-vrv" /></defs>
      <path className="sys-icon__line" d="M28 18 V28 M10 38 V28 H46 V38 M28 28 V38" />
      {ROOMS.map((x, i) => (
        <path key={`p${x}`} className="sys-icon__pulse" pathLength={1} d={x === 22 ? "M28 18 V38" : `M28 18 V28 H${x + 6} V38`} stroke="url(#sys-vrv)" style={{ animationDelay: `${i * 1.2}s` }} />
      ))}
      {/* dàn nóng: khung và quạt quay */}
      <rect className="sys-icon__line" x="18" y="3" width="20" height="16" rx="3" />
      <g className="sys-icon__fan">
        <path className="sys-icon__line" d="M28 6 V16 M23.7 13.5 L32.3 8.5 M23.7 8.5 L32.3 13.5" />
      </g>
      {/* mỗi phòng: cả khung đen lẫn màu nở ra và bo tròn khi được bật */}
      {ROOMS.map((x, i) => (
        <g key={x} className="sys-icon__unit" style={{ animationDelay: `${i * 1.2}s` }}>
          <rect className="sys-icon__room" x={x} y="38" width="12" height="12" rx="3" fill="url(#sys-vrv)" style={{ animationDelay: `${i * 1.2}s` }} />
          <rect className="sys-icon__line sys-icon__frame" x={x} y="38" width="12" height="12" rx="3" style={{ animationDelay: `${i * 1.2}s` }} />
        </g>
      ))}
    </svg>
  );
}

export function FreshAirIcon() {
  const paths = ["M4 20 H34 A6 6 0 1 0 28 14", "M4 29 H46 A6 6 0 1 0 40 23", "M4 38 H32 A6 6 0 1 1 26 44"];
  return (
    <svg className="sys-icon sys-icon--air" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
      <defs><Gradient id="sys-air" /></defs>
      {paths.map((d, i) => <path key={d} className="sys-icon__line sys-icon__wind" pathLength={1} d={d} style={{ animationDelay: `${i * 0.45}s` }} />)}
      {paths.map((d, i) => <path key={`p${d}`} className="sys-icon__flow" pathLength={1} d={d} stroke="url(#sys-air)" style={{ animationDelay: `${i * 0.45}s` }} />)}
    </svg>
  );
}
