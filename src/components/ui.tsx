import Link from 'next/link';
import { preload } from 'react-dom';
import { PLACES, ringDecor, stickerUrl, type Place, type StickerName } from '@/lib/art';

export function Ribbon({ children, className = '', color }: { children: React.ReactNode; className?: string; color?: string }) {
  return (
    <span className={`ribbon ${className}`} style={color ? { background: color } : undefined}>
      <span className="text-[15px]">{children}</span>
    </span>
  );
}

export function Logo({ size = 64, className = '' }: { size?: number; className?: string }) {
  return (
    <div className={`inline-block -skew-x-[8deg] ${className}`} aria-label="Battle du Bide" role="img">
      <div className="extrude" style={{ fontSize: size }} aria-hidden>
        BATTLE<br />DU BIDE
      </div>
    </div>
  );
}

export function Icon({ name, size = 22, className = '' }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={className}
      style={{ fill: DUO.has(name) ? 'color-mix(in srgb, currentColor 26%, transparent)' : 'none', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
      {ICONS[name]}
    </svg>
  );
}

/** Icônes à forme fermée : un aplat léger de leur couleur leur donne du corps. */
const DUO = new Set<string>(['help', 'user', 'lock', 'fire', 'zap', 'laugh', 'glove', 'mic', 'bell', 'trophy', 'calendar', 'clock', 'coins', 'camera']);

const ICONS = {
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4" /><path d="M12 17h.01" /></>,
  ring: <><path d="M3 20V8M21 20V8" /><path d="M3 10h18M3 14h18M3 18h18" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a7 7 0 0 1 16 0v1" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  lock: <><path d="M6 11h12v10H6z" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  check: <path d="M5 12l4 4L19 6" />,
  fire: <path d="M12 3c1 3 4.5 4.6 4.5 9a4.5 4.5 0 0 1-9 0c0-2.2 1-3.4 2.2-4.4 0 2 .9 3.1 2.1 3.1 0-3-1.1-5 .2-7.7z" />,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  laugh: <><circle cx="12" cy="12" r="9" /><path d="M8 14s1.5 2.5 4 2.5 4-2.5 4-2.5" /><path d="M8.5 9.5h2M13.5 9.5h2" /></>,
  glove: <><path d="M8.5 16.5V11H7a3 3 0 0 1 0-6h1.4A5 5 0 0 1 12 3.5h2.5A5 5 0 0 1 19.5 8.500V11a5 5 0 0 1-2 4v1.500z" /><path d="M8.5 11h3.2" /><path d="M8 20.500h10" /></>,
  mic: <><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></>,
  play: <path d="M8 5v14l11-7z" style={{ fill: 'currentColor' }} />,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3" /><path d="M12 13v4M9 21h6M10 17h4" /></>,
  calendar: <><path d="M4 6h16v14H4z" /><path d="M4 10h16" /><path d="M8 3v4M16 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  coins: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l4 6M21 9l-4 6" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="4" /></>,
  logout: <><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></>
};

/** Vignette peinte. Décorative : le texte voisin dit toujours la même chose. `off` la grise (pas encore obtenue). */
export function Sticker({ name, size = 48, off = false, className = '' }: { name: StickerName; size?: number; off?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={stickerUrl(name)} alt="" width={size} height={size} draggable={false} decoding="async" className={`sticker ${off ? 'sticker-off' : ''} ${className}`} />;
}

/** Titre d'une section, avec une information ou un lien à droite. */
export function SectionTitle({ children, right, id }: { children: React.ReactNode; right?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="titre min-w-0">{children}</h2>
      {right ? <div className="shrink-0 text-[13px] text-lilas">{right}</div> : null}
    </div>
  );
}

export function BackLink({ href, label = 'Retour' }: { href: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-prune bg-violet text-soleil">
      <Icon name="back" />
    </Link>
  );
}

export function TopBar({ back, kicker, title, right }: { back?: string; kicker?: string; title: string; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b-[3px] border-encre bg-nuit/92 px-4 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur">
      {back ? <BackLink href={back} /> : null}
      <div className="min-w-0 flex-1">
        {kicker ? <div className="label truncate">{kicker}</div> : null}
        <h1 className="truncate font-display text-[22px] leading-tight">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** Barre de vie inclinée façon arcade : `max` PV pleine, crans tous les 25 PV, dégâts du soir en rouge, braise sous 25 PV. */
export function HpBar({ hp, max, ghost = 0, reverse = false, label, slim = false }: { hp: number; max: number; ghost?: number; reverse?: boolean; label: string; slim?: boolean }) {
  const v = Math.max(0, Math.min(max, hp));
  const g = Math.max(0, Math.min(max - v, ghost));
  const pct = (n: number) => `${(n / max) * 100}%`;
  const notches = Array.from({ length: Math.ceil(max / 25) - 1 }, (_, i) => pct((i + 1) * 25));
  return (
    <div role="img" aria-label={label}
      className={`relative flex overflow-hidden border-encre bg-[#4A1230] ${slim ? 'h-[15px] border-2' : 'h-[24px] border-[3px] shadow-[0_0_0_2px_#FFF4E3]'} ${reverse ? 'flex-row-reverse skew-x-[16deg]' : '-skew-x-[16deg]'}`}>
      <div className="h-full transition-[width] duration-700 ease-out" style={{ width: pct(v), background: v <= 25 ? 'linear-gradient(180deg,#FFB08A 0 34%,#F2552C 34% 78%,#C93A1B 78%)' : 'linear-gradient(180deg,#FFF0A8 0 34%,#FFD23D 34% 78%,#F0B020 78%)' }} />
      <div className="h-full bg-rouge transition-[width] duration-700" style={{ width: pct(g) }} />
      <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${notches.map((x) => `transparent 0 calc(${x} - 1px), rgba(20,10,34,.5) 0 calc(${x} + 1px)`).join(', ')}, transparent 0)` }} />
    </div>
  );
}

export function Gauge({ value, max = 7, label, slim = false }: { value: number; max?: number; label?: string; slim?: boolean }) {
  return (
    <div className={`flex -skew-x-[16deg] ${slim ? 'gap-[3px] max-[359px]:gap-[2px]' : 'gap-1'}`} role="img" aria-label={label ?? `Jauge de super : ${value} crans sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <div key={i} className={`${slim ? 'h-[11px] w-[9px] max-[359px]:w-[7px]' : 'h-[16px] w-[18px]'} border-2 ${i < value ? 'border-encre' : 'border-prune bg-encre'}`}
          style={i < value ? { background: 'linear-gradient(180deg,#A9E4FF 0 35%,#2BB5FF 35%)' } : undefined} />
      ))}
    </div>
  );
}

/**
 * Scène peinte. `place` : le ring au coucher du soleil (défaut), le vestiaire ou la façade de la salle.
 * `flame` est le palier de la flamme du ring (0 à 3) : 1 allume les braseros, 2 ajoute les projecteurs et les fanions,
 * 3 les cordes d'or et le feu d'artifice. `voile` assombrit le haut, pour un titre ou des barres de vie.
 */
export function RingScene({ height = 280, children, place = 'ring', className = '', flame = 0, voile = false }: { height?: number; children?: React.ReactNode; place?: Place; className?: string; flame?: number; voile?: boolean }) {
  const url = place === 'ring' ? ringDecor(flame) : PLACES[place];
  preload(url, { as: 'image', fetchPriority: 'high' });
  return (
    <div className={`decor ${voile ? 'decor-voile' : ''} ${className}`} style={{ height, backgroundImage: `url(${url})` }}>
      {place === 'ring' && flame >= 1 ? <div className="decor-lueur" aria-hidden /> : null}
      {children}
    </div>
  );
}

export function Burst({ text, sub, className = '', color = '#FFD23D' }: { text: string; sub?: string; className?: string; color?: string }) {
  const pts: string[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 12 - Math.PI / 2;
    const r = i % 2 === 0 ? (i % 4 === 0 ? 58 : 50) : 34;
    pts.push(`${Math.round(60 + Math.cos(a) * r)},${Math.round(50 + Math.sin(a) * r * 0.82)}`);
  }
  return (
    <div className={`pointer-events-none relative grid place-items-center ${className}`} style={{ width: 150, height: 122 }}>
      <svg viewBox="0 0 120 100" width="150" height="122" className="absolute inset-0" aria-hidden style={{ overflow: 'visible' }}>
        <polygon points={pts.join(' ')} style={{ fill: color, stroke: '#140A22', strokeWidth: 4, strokeLinejoin: 'round' }} />
      </svg>
      <div className="relative -rotate-6 text-center leading-none">
        <div className={`stroke-text whitespace-nowrap font-sans font-black italic text-magenta ${text.length > 7 ? 'text-[21px]' : text.length > 5 ? 'text-[25px]' : 'text-[30px]'}`}>{text}</div>
        {sub ? <div className="mt-1 font-display text-[15px] text-encre">{sub}</div> : null}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card-line px-4 py-6 text-center text-sm text-lilas">{children}</div>;
}
