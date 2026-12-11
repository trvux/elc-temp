// Ô 02 của hero (elc-temp#115): cửa sổ "bản vẽ CAD thành báo giá" trên wallpaper (học cơ chế /rex: cửa sổ app thật, nổi bóng, cắt ở đáy ô).
// Màn hình CAD: nền tối, nét mảnh, lớp màu (thiết bị, ống đồng, ống gió), kích thước, dòng lệnh. Bên cạnh là bảng khối lượng bóc từ bản vẽ.
// Số liệu là VÍ DỤ MINH HOẠ (có nhãn trên cửa sổ); thay bằng một công trình mẫu thật của ELC khi có. Chuyển động chỉ bằng CSS, tắt khi prefers-reduced-motion.
const COPPER = ["M354 20 V84 H313", "M354 20 V46 H95 V70", "M354 84 V200 H214", "M95 98 V200 H80"];
const CASSETTES: [number, number][] = [[81, 70], [285, 70]];
const SPLITS: [number, number][] = [[56, 196], [190, 196]];
const ROOMS: [string, number, number][] = [["KHÁCH", 36, 140], ["BẾP", 210, 140], ["PHÒNG NGỦ 1", 34, 244], ["PHÒNG NGỦ 2", 118, 244], ["WC", 282, 244]];
const ROWS = [
  { item: "Tầng 1 · VRV", note: "1 dàn nóng, 3 dàn lạnh", device: 118, material: 22, labor: 14 },
  { item: "Tầng 2 · Multi", note: "1 dàn nóng, 4 phòng", device: 96, material: 18, labor: 12 },
  { item: "Khí tươi · ERV", note: "350 m³/h, ống gió", device: 42, material: 9, labor: 6 },
];
const SUM = ROWS.reduce((s, r) => ({ device: s.device + r.device, material: s.material + r.material, labor: s.labor + r.labor }), { device: 0, material: 0, labor: 0 });
const LAYERS: [string, string][] = [["thiết bị", "cad-key--unit"], ["ống đồng", "cad-key--copper"], ["ống gió", "cad-key--duct"]];

export function QuoteWindow() {
  return (
    <div className="hero-stage min-w-0 rounded-[14px]">
      <figure className="stage-win" aria-label="Ví dụ minh hoạ: bản vẽ mặt bằng và bảng khối lượng báo giá tách thiết bị, vật tư, nhân công">
        <figcaption className="stage-win__bar">
          <span><span className="stage-lights" aria-hidden><i /><i /><i /></span>nha-pho-3-tang.dwg</span>
          <span className="stage-win__tag">Ví dụ minh hoạ</span>
        </figcaption>
        <div className="stage-win__body">
          <div className="cad">
            <svg viewBox="0 0 400 280" className="cad__plan" role="img" aria-label="Mặt bằng: ống đồng nối dàn nóng tới các dàn lạnh, ống gió cấp khí tươi">
              <g className="cad-wall"><rect x="20" y="24" width="360" height="232" /><rect x="26" y="30" width="348" height="220" opacity=".5" /><path d="M200 30 V150 M26 150 H374 M110 150 V250 M270 150 V250" /></g>
              <g className="cad-dim"><path d="M20 12 H380 M20 8 V16 M380 8 V16 M8 24 V256 M4 24 H12 M4 256 H12" /><text x="200" y="9" textAnchor="middle">12 000</text><text x="6" y="140" textAnchor="middle" transform="rotate(-90 6 140)">9 000</text></g>
              <g className="cad-room">{ROOMS.map(([t, x, y]) => (<text key={t} x={x} y={y}>{t}</text>))}</g>
              <path className="cad-duct stage-pipe" pathLength={1} d="M60 35 H340 V43 H60 Z" style={{ animationDelay: "0.4s" }} />
              {COPPER.map((d, i) => (<path key={d} d={d} pathLength={1} className="cad-copper stage-pipe" style={{ animationDelay: `${0.9 + i * 0.45}s` }} />))}
              {CASSETTES.map(([x, y], i) => (<g key={x} className="cad-unit stage-unit" style={{ animationDelay: `${0.7 + i * 0.3}s` }}><rect x={x} y={y} width="28" height="28" /><path d={`M${x} ${y} L${x + 28} ${y + 28} M${x + 28} ${y} L${x} ${y + 28}`} /></g>))}
              {SPLITS.map(([x, y], i) => (<rect key={x} className="cad-unit stage-unit" x={x} y={y} width="24" height="8" style={{ animationDelay: `${1 + i * 0.3}s` }} />))}
              <rect className="cad-outdoor stage-unit" x="336" y="2" width="36" height="18" />
            </svg>
            <p className="cad__cmd"><span>Lệnh:</span> BÓC_TÁCH<br />4 dàn lạnh · 1 dàn nóng · 38 m ống đồng · 24 m ống gió</p>
          </div>
          <div className="min-w-0">
            <ul className="cad-keys" aria-label="Các lớp bản vẽ">{LAYERS.map(([t, c]) => (<li key={t} className={`cad-key ${c}`}>{t}</li>))}</ul>
            <table className="stage-quote">
              <caption className="sr-only">Báo giá ví dụ, đơn vị triệu đồng</caption>
              <thead><tr><th scope="col">Hạng mục</th><th scope="col">Thiết bị</th><th scope="col">Vật tư</th><th scope="col">Nhân công</th></tr></thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={r.item} className="stage-row" style={{ animationDelay: `${2.4 + i * 0.5}s` }}>
                    <th scope="row"><span>{r.item}</span><small>{r.note}</small></th>
                    <td>{r.device}</td><td>{r.material}</td><td>{r.labor}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="stage-row" style={{ animationDelay: `${2.4 + ROWS.length * 0.5}s` }}>
                  <th scope="row">Tổng <small>triệu đồng</small></th>
                  <td>{SUM.device}</td><td>{SUM.material}</td><td>{SUM.labor}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </figure>
      <span aria-hidden className="hero-stage__band" />
      <span aria-hidden className="hero-stage__grain" />
    </div>
  );
}
