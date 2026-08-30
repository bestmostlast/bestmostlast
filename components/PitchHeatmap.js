const HOME_COLOR = "#3987e5";
const AWAY_COLOR = "#e66767";

function Blob({ x, y, color, intensity }) {
  return (
    <div
      className="absolute rounded-full"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: "34%",
        height: "34%",
        transform: "translate(-50%, -50%)",
        background: `radial-gradient(circle, ${color} 0%, ${color}00 70%)`,
        opacity: 0.55 * intensity,
        filter: "blur(6px)",
        mixBlendMode: "screen",
        transition: "left 0.5s ease-out, top 0.5s ease-out, opacity 0.4s ease-out",
      }}
    />
  );
}

export default function PitchHeatmap({ frame }) {
  return (
    <div className="relative w-full aspect-[3/2] rounded-lg overflow-hidden border border-shadow" style={{ background: "#0d2818" }}>
      {/* pitch markings */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 66.7" preserveAspectRatio="none">
        <g stroke="rgba(255,255,255,0.28)" strokeWidth="0.4" fill="none">
          <rect x="1" y="1" width="98" height="64.7" />
          <line x1="50" y1="1" x2="50" y2="65.7" />
          <circle cx="50" cy="33.35" r="9" />
          <rect x="1" y="16.85" width="14" height="33" />
          <rect x="85" y="16.85" width="14" height="33" />
          <rect x="1" y="26.85" width="5" height="13" />
          <rect x="94" y="26.85" width="5" height="13" />
        </g>
      </svg>

      {/* heat blobs */}
      <div className="absolute inset-0">
        {frame.home.map((b, i) => (
          <Blob key={`h${i}`} x={b.x} y={b.y} color={HOME_COLOR} intensity={frame.intensity} />
        ))}
        {frame.away.map((b, i) => (
          <Blob key={`a${i}`} x={b.x} y={b.y} color={AWAY_COLOR} intensity={frame.intensity} />
        ))}
      </div>

      <span className="absolute bottom-1 left-2 text-[10px] text-white/40 font-semibold">Fenerbahçe attack →</span>
      <span className="absolute bottom-1 right-2 text-[10px] text-white/40 font-semibold">← Samsunspor attack</span>
    </div>
  );
}
