import { useRef, useState } from 'react';
import type { LifeWheelScore } from '../../types/models';

interface LifeWheelRadarProps {
  scores: LifeWheelScore[];
  onChangeScore: (item: LifeWheelScore, nextScore: number) => void;
}

export function LifeWheelRadar({ scores, onChangeScore }: LifeWheelRadarProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 112;
  const count = scores.length;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / count;
  const pointAt = (idx: number, score: number) => {
    const r = (Math.max(0, Math.min(10, score)) / 10) * maxR;
    const a = angleFor(idx);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  };

  const rings = [2, 4, 6, 8, 10];
  const polygonPoints = scores
    .map((s, idx) => {
      const p = pointAt(idx, s.score);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const updateFromPointer = (clientX: number, clientY: number, item: LifeWheelScore, idx: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * size;
    const py = ((clientY - rect.top) / rect.height) * size;
    const a = angleFor(idx);
    const proj = (px - cx) * Math.cos(a) + (py - cy) * Math.sin(a);
    const score = Math.max(1, Math.min(10, Math.round((proj / maxR) * 10)));
    if (score !== item.score) onChangeScore(item, score);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[360px] mx-auto select-none touch-none"
      role="img"
      aria-label="Interactive Life Wheel radar chart"
    >
      <defs>
        <radialGradient id="nap-wheel-fill" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="var(--nap-accent-bright)" stopOpacity="0.62" />
          <stop offset="100%" stopColor="var(--nap-accent)" stopOpacity="0.30" />
        </radialGradient>
        <filter id="nap-wheel-glow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Concentric octagonal rings */}
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={scores
            .map((_, idx) => {
              const p = pointAt(idx, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ')}
          fill="none"
          stroke={ring === 10 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.11)'}
          strokeWidth={ring === 10 ? '1.2' : '1'}
        />
      ))}

      {/* Spokes */}
      {scores.map((s, idx) => {
        const end = pointAt(idx, 10);
        return (
          <line
            key={s.id}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="rgba(255, 255, 255, 0.13)"
            strokeWidth="1"
          />
        );
      })}

      {/* Glowing filled radar polygon (only drawn when at least one area is rated) */}
      {scores.some((s) => s.score > 0) && (
        <polygon
          points={polygonPoints}
          fill="url(#nap-wheel-fill)"
          stroke="var(--nap-accent-soft)"
          strokeWidth="2"
          filter="url(#nap-wheel-glow)"
          style={{ transition: draggingKey ? undefined : 'all 220ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      )}

      {/* Interactive draggable vertex dots + labels */}
      {scores.map((s, idx) => {
        const p = pointAt(idx, s.score > 0 ? s.score : 5);
        const labelPos = pointAt(idx, 12.15);
        const isDragging = draggingKey === s.key;
        return (
          <g key={s.id}>
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[var(--nap-text-main)] font-display text-[11px] font-bold tracking-[0.08em] uppercase"
            >
              {s.label} <tspan className={s.score > 0 ? 'fill-[var(--nap-accent-bright)]' : 'fill-[var(--nap-text-muted)]'}>{s.score > 0 ? s.score : '—'}</tspan>
            </text>
            {/* Larger invisible hit area for easy dragging */}
            <circle
              cx={p.x}
              cy={p.y}
              r="14"
              fill="transparent"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingKey(s.key);
                updateFromPointer(e.clientX, e.clientY, s, idx);
              }}
              onPointerMove={(e) => {
                if (draggingKey === s.key) {
                  updateFromPointer(e.clientX, e.clientY, s, idx);
                }
              }}
              onPointerUp={() => setDraggingKey(null)}
            />
            {s.score > 0 ? (
              <circle
                cx={p.x}
                cy={p.y}
                r={isDragging ? 7 : 5}
                fill="var(--nap-accent-soft)"
                stroke="var(--nap-accent-ink)"
                strokeWidth="1.5"
                className="pointer-events-none"
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(var(--nap-accent-rgb),0.9))',
                  transition: 'r 120ms ease',
                }}
              />
            ) : (
              <circle
                cx={p.x}
                cy={p.y}
                r={4}
                fill="rgba(var(--nap-accent-rgb), 0.25)"
                stroke="rgba(var(--nap-accent-rgb), 0.5)"
                strokeWidth="1"
                className="pointer-events-none"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
