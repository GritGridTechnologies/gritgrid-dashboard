import { BRAND, MARK_BOX, TILE, getMarkArt, type MarkDetail } from "@/lib/brand/logo-art";
import { cn } from "@/lib/utils";

export type GritGridLogoVariant = "mark" | "tile" | "full";

export interface GritGridLogoProps {
  /** "mark" = bare globe/G, "tile" = mark on the dark-purple tile, "full" = tile + wordmark. */
  variant?: GritGridLogoVariant;
  /** Square size in px for the mark or tile. */
  size?: number;
  /** Overrides the mesh detail. Defaults to the simplified mark at 48px and below. */
  detail?: MarkDetail;
  /** For variant="full": place the mark inside the dark-purple tile (default) or keep it bare. */
  tile?: boolean;
  /** For variant="full": small uppercase line under the wordmark. */
  subtitle?: string | null;
  /** Accessible name when the logo stands alone. Omit when adjacent text already names the brand. */
  label?: string;
  className?: string;
  wordmarkClassName?: string;
}

function MarkBody({ detail }: { detail: MarkDetail }) {
  const art = getMarkArt(detail);
  return (
    <>
      {art.mesh.map((s, i) => (
        <path
          key={`mesh-${i}`}
          d={s.d}
          fill="none"
          stroke={s.color}
          strokeWidth={s.width}
          strokeLinecap={s.cap}
          strokeLinejoin={s.join}
        />
      ))}
      {art.dots.map((d, i) => (
        <circle key={`dot-${i}`} cx={d.cx} cy={d.cy} r={d.r} fill={d.color} />
      ))}
      {art.ring.map((s, i) => (
        <path
          key={`ring-${i}`}
          d={s.d}
          fill="none"
          stroke={s.color}
          strokeWidth={s.width}
          strokeLinecap={s.cap}
          strokeLinejoin={s.join}
        />
      ))}
      {art.glyph.map((s, i) => (
        <path
          key={`glyph-${i}`}
          d={s.d}
          fill="none"
          stroke={s.color}
          strokeWidth={s.width}
          strokeLinecap={s.cap}
          strokeLinejoin={s.join}
        />
      ))}
    </>
  );
}

function BareMark({ size, detail, label, className }: { size: number; detail: MarkDetail; label?: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`}
      width={size}
      height={size}
      focusable="false"
      className={cn("shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <MarkBody detail={detail} />
    </svg>
  );
}

function TiledMark({ size, detail, label, className }: { size: number; detail: MarkDetail; label?: string; className?: string }) {
  const scale = size <= 40 ? TILE.markScaleCompact : TILE.markScale;
  const inner = MARK_BOX - TILE.innerInset * 2;
  const border = TILE.border;
  return (
    <svg
      viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`}
      width={size}
      height={size}
      focusable="false"
      className={cn("brand-tile-shadow shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <rect width={MARK_BOX} height={MARK_BOX} rx={TILE.radius} fill={BRAND.tileBg} />
      <rect x={TILE.innerInset} y={TILE.innerInset} width={inner} height={inner} rx={TILE.innerRadius} fill={BRAND.tileInner} />
      <g transform={`translate(${MARK_BOX / 2} ${MARK_BOX / 2}) scale(${scale}) translate(${-MARK_BOX / 2} ${-MARK_BOX / 2})`}>
        <MarkBody detail={detail} />
      </g>
      <rect
        x={border / 2}
        y={border / 2}
        width={MARK_BOX - border}
        height={MARK_BOX - border}
        rx={TILE.radius - border / 2}
        fill="none"
        stroke={BRAND.tileBorder}
        strokeWidth={border}
      />
    </svg>
  );
}

export function GritGridLogo({
  variant = "mark",
  size = 36,
  detail,
  tile = true,
  subtitle,
  label,
  className,
  wordmarkClassName,
}: GritGridLogoProps) {
  const resolvedDetail: MarkDetail = detail ?? (size <= 48 ? "simple" : "full");

  if (variant === "mark") {
    return <BareMark size={size} detail={resolvedDetail} label={label} className={cn("brand-mark-glow", className)} />;
  }

  const mark = tile ? (
    <TiledMark size={size} detail={resolvedDetail} label={variant === "tile" ? label : undefined} className={variant === "tile" ? className : undefined} />
  ) : (
    <BareMark size={size} detail={resolvedDetail} label={variant === "tile" ? label : undefined} className={variant === "tile" ? className : undefined} />
  );

  if (variant === "tile") return mark;

  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {mark}
      <span className={cn("min-w-0 leading-tight", wordmarkClassName)}>
        <span className="block truncate text-sm font-semibold tracking-tight text-ink">GritGrid</span>
        {subtitle ? (
          <span className="block truncate text-[10px] font-medium uppercase tracking-[0.16em] text-muted">{subtitle}</span>
        ) : null}
      </span>
    </span>
  );
}
