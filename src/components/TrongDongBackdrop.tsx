import React from "react";

const STAR_POINTS = 14;
const CIRCLET_COUNT = 28;
const SAWTOOTH_COUNT = 36;
const BIRD_COUNT = 8;

function polar(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [Number((r * Math.cos(rad)).toFixed(2)), Number((r * Math.sin(rad)).toFixed(2))];
}

/**
 * SVG Trống Đồng Đông Sơn dùng chung cho Banner và Thanh điều hướng.
 */
function TrongDongSvg({
  className,
  maskId,
}: {
  className: string;
  maskId: string;
}) {
  // Ngôi sao 14 cánh ở tâm trống (tượng trưng 14 đời truyền nối)
  const starPath = (() => {
    const outerR = 62;
    const innerR = 23;
    const step = 360 / STAR_POINTS;
    const pts: string[] = [];
    for (let i = 0; i < STAR_POINTS; i++) {
      const [ox, oy] = polar(outerR, i * step - 90);
      const [ix, iy] = polar(innerR, i * step + step / 2 - 90);
      pts.push(`${i === 0 ? "M" : "L"}${ox},${oy}`, `L${ix},${iy}`);
    }
    return pts.join(" ") + " Z";
  })();

  // Các tia tam giác xen kẽ giữa cánh sao
  const interRays = Array.from({ length: STAR_POINTS }, (_, i) => {
    const angle = i * (360 / STAR_POINTS) + 360 / STAR_POINTS / 2 - 90;
    const [x1, y1] = polar(30, angle - 7);
    const [x2, y2] = polar(30, angle + 7);
    const [xt, yt] = polar(60, angle);
    return `M${x1},${y1} L${xt},${yt} L${x2},${y2} Z`;
  });

  // Vòng tròn tiếp tuyến nhỏ có chấm tâm
  const circlets = Array.from({ length: CIRCLET_COUNT }, (_, i) => {
    const [cx, cy] = polar(92, i * (360 / CIRCLET_COUNT));
    return { cx, cy };
  });

  // Vành răng lược hướng tâm (comb ticks)
  const innerTicks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5;
    const [x1, y1] = polar(68, a);
    const [x2, y2] = polar(76, a);
    return { x1, y1, x2, y2 };
  });

  const outerTicks = Array.from({ length: 108 }, (_, i) => {
    const a = i * (360 / 108);
    const [x1, y1] = polar(212, a);
    const [x2, y2] = polar(224, a);
    return { x1, y1, x2, y2 };
  });

  // Vành tam giác răng cưa
  const sawtooths = Array.from({ length: SAWTOOTH_COUNT }, (_, i) => {
    const step = 360 / SAWTOOTH_COUNT;
    const a0 = i * step;
    const [x1, y1] = polar(112, a0);
    const [x2, y2] = polar(112, a0 + step);
    const [xt, yt] = polar(128, a0 + step / 2);
    return `M${x1},${y1} L${xt},${yt} L${x2},${y2} Z`;
  });

  // Vành Chim Lạc cách điệu bay ngược chiều kim đồng hồ
  const birds = Array.from({ length: BIRD_COUNT }, (_, i) => i * (360 / BIRD_COUNT));

  const gradId = `${maskId}-grad`;

  return (
    <svg viewBox="-250 -250 500 500" className={className} fill="none">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="70%" stopColor="white" stopOpacity="0.85" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={maskId}>
          <rect x="-250" y="-250" width="500" height="500" fill={`url(#${gradId})`} />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`}>
        <circle cx="0" cy="0" r="14" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="0" cy="0" r="5" fill="currentColor" />
        <path d={starPath} fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.2" />

        {interRays.map((d, idx) => (
          <path key={`ray-${idx}`} d={d} stroke="currentColor" strokeWidth="0.9" fill="currentColor" fillOpacity="0.18" />
        ))}

        {[66, 78, 106, 110, 132, 138, 204, 210, 226, 238].map((r) => (
          <circle
            key={`ring-${r}`}
            cx="0"
            cy="0"
            r={r}
            stroke="currentColor"
            strokeWidth={r === 138 || r === 204 ? "1.6" : "1"}
          />
        ))}

        {innerTicks.map((t, i) => (
          <line key={`it-${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="currentColor" strokeWidth="0.9" />
        ))}
        {outerTicks.map((t, i) => (
          <line key={`ot-${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="currentColor" strokeWidth="0.9" />
        ))}

        {circlets.map((c, i) => (
          <g key={`circ-${i}`}>
            <circle cx={c.cx} cy={c.cy} r="8" stroke="currentColor" strokeWidth="0.9" />
            <circle cx={c.cx} cy={c.cy} r="2.2" fill="currentColor" />
          </g>
        ))}

        {sawtooths.map((d, i) => (
          <path
            key={`saw-${i}`}
            d={d}
            stroke="currentColor"
            strokeWidth="0.9"
            fill={i % 2 === 0 ? "currentColor" : "none"}
            fillOpacity="0.25"
          />
        ))}

        {birds.map((angle, i) => (
          <g key={`bird-${i}`} transform={`rotate(${angle}) translate(0, -171)`}>
            <path
              d="M-24,2 C-14,-4 -4,-4 5,-1 L22,-8 L11,-1 L27,-2 L10,3 C2,5 -6,6 -16,5 L-29,9 L-22,4 Z"
              fill="currentColor"
              fillOpacity="0.65"
            />
            <path
              d="M-14,3 L-32,-5 L-22,2 M4,-2 L-3,-13 L8,-3"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * Họa tiết Trống Đồng Đông Sơn mờ làm nền trang nghiêm cho Banner Hoành Phi.
 */
export function TrongDongBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
    >
      <TrongDongSvg
        maskId="trongDongBannerMask"
        className="h-[155%] w-[155%] max-w-none text-[#f4d87c] opacity-[0.13] sm:h-[140%] sm:w-auto"
      />
    </div>
  );
}

/**
 * Khung viền hoa văn hồi văn 4 góc truyền thống bao quanh Banner.
 */
function CornerMotif({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {/* Khung góc kép */}
      <path
        d="M4,76 L4,14 C4,8.5 8.5,4 14,4 L76,4"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M11,76 L11,17 C11,13.7 13.7,11 17,11 L76,11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.85"
      />
      {/* Hoa văn hồi văn chữ Vạn / mây góc */}
      <path
        d="M11,42 L24,42 L24,30 L17,30 L17,36 L20,36 M42,11 L42,24 L30,24 L30,17 L36,17 L36,20"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
      />
      {/* Điểm nhấn góc ngọc */}
      <path
        d="M18,18 L28,18 L23,23 Z M18,18 L18,28 L23,23 Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <circle cx="11" cy="11" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function BannerOrnateFrame() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none text-[#e7c667]"
    >
      {/* Viền đôi chạy quanh banner */}
      <div className="absolute inset-2.5 rounded-xl border border-[#e7c667]/55 sm:inset-3" />
      <div className="absolute inset-3.5 rounded-lg border border-[#e7c667]/30 sm:inset-4.5" />

      {/* 4 góc hoa văn hồi văn đối xứng */}
      <CornerMotif className="absolute top-2.5 left-2.5 h-12 w-12 opacity-90 sm:top-3 sm:left-3 sm:h-16 sm:w-16" />
      <CornerMotif className="absolute top-2.5 right-2.5 h-12 w-12 -scale-x-100 opacity-90 sm:top-3 sm:right-3 sm:h-16 sm:w-16" />
      <CornerMotif className="absolute bottom-2.5 left-2.5 h-12 w-12 -scale-y-100 opacity-90 sm:bottom-3 sm:left-3 sm:h-16 sm:w-16" />
      <CornerMotif className="absolute right-2.5 bottom-2.5 h-12 w-12 -scale-x-100 -scale-y-100 opacity-90 sm:right-3 sm:bottom-3 sm:h-16 sm:w-16" />

      {/* Điểm nhấn hoa văn giữa cạnh trên & dưới */}
      <div className="absolute top-1.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#761717] px-3 py-0.5 sm:top-2">
        <span className="h-1.5 w-1.5 rotate-45 bg-[#e7c667]" />
        <span className="h-2 w-2 rotate-45 border border-[#e7c667] bg-[#c59b27]" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#e7c667]" />
      </div>
      <div className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#641212] px-3 py-0.5 sm:bottom-2">
        <span className="h-1.5 w-1.5 rotate-45 bg-[#e7c667]" />
        <span className="h-2 w-2 rotate-45 border border-[#e7c667] bg-[#c59b27]" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#e7c667]" />
      </div>
    </div>
  );
}

/**
 * Dải hoa văn hồi văn chạy ngang viền trên/dưới thanh điều hướng.
 */
function FretworkStrip({ position }: { position: "top" | "bottom" }) {
  return (
    <div
      className={`absolute right-0 left-0 h-[5px] opacity-85 ${
        position === "top" ? "top-0.5" : "bottom-0.5"
      }`}
    >
      <svg className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern
            id={`fret-${position}`}
            width="24"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0,2.5 L6,2.5 L6,0.5 L12,0.5 L12,4.5 L18,4.5 L18,2.5 L24,2.5"
              fill="none"
              stroke="#e7c667"
              strokeWidth="0.9"
              strokeOpacity="0.7"
            />
          </pattern>
        </defs>
        <rect width="100%" height="5" fill={`url(#fret-${position})`} />
      </svg>
    </div>
  );
}

/**
 * Nền Trống Đồng Đông Sơn mờ và viền hoa văn trang nghiêm cho Thanh điều hướng (Header).
 */
export function NavbarOrnateBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none text-[#e7c667]"
    >
      {/* Trống đồng đặt chìm ở giữa và 2 bên cân xứng */}
      <div className="absolute inset-0 flex items-center justify-center">
        <TrongDongSvg
          maskId="trongDongNavCenterMask"
          className="h-[340px] w-[340px] text-[#f4d87c] opacity-[0.11]"
        />
      </div>
      <div className="absolute top-1/2 -left-24 hidden -translate-y-1/2 lg:block">
        <TrongDongSvg
          maskId="trongDongNavLeftMask"
          className="h-[260px] w-[260px] text-[#f4d87c] opacity-[0.09]"
        />
      </div>
      <div className="absolute top-1/2 -right-24 hidden -translate-y-1/2 lg:block">
        <TrongDongSvg
          maskId="trongDongNavRightMask"
          className="h-[260px] w-[260px] text-[#f4d87c] opacity-[0.09]"
        />
      </div>

      {/* Đường viền chỉ vàng kép và dải hoa văn hồi văn trên/dưới */}
      <div className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#c59b27]/40 via-[#f4d87c]/90 to-[#c59b27]/40" />
      <FretworkStrip position="top" />
      <FretworkStrip position="bottom" />
      <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-gradient-to-r from-[#c59b27]/50 via-[#f4d87c] to-[#c59b27]/50" />
    </div>
  );
}

/**
 * Song Long chầu hai bên góc trên Banner Hoành Phi, kích thước cân đối theo màn hình.
 */
export function BannerDragons() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden select-none"
    >
      {/* Rồng trái hướng đầu vào giữa */}
      <img
        src="/images/dragon-gold.png"
        alt=""
        className="absolute top-5 left-5 h-auto w-20 object-contain opacity-45 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:top-6 sm:left-8 sm:w-28 sm:opacity-85 md:w-36 lg:top-7 lg:left-10 lg:w-44 lg:opacity-95 xl:w-52"
      />
      {/* Rồng phải lật đối xứng hướng đầu vào giữa */}
      <img
        src="/images/dragon-gold.png"
        alt=""
        className="absolute top-5 right-5 h-auto w-20 -scale-x-100 object-contain opacity-45 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:top-6 sm:right-8 sm:w-28 sm:opacity-85 md:w-36 lg:top-7 lg:right-10 lg:w-44 lg:opacity-95 xl:w-52"
      />
    </div>
  );
}
