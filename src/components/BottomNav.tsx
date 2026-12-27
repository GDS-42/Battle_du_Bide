'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Sticker } from './ui';

const SIDE = 'flex min-h-[60px] flex-col items-center justify-center gap-0.5 font-display text-[13px]';

/**
 * Barre du bas. La pesée est l'action de chaque matin : son bouton rond dépasse au centre.
 * `todo` : la pesée du jour n'est pas faite, le bouton est allumé et porte une pastille.
 */
export function BottomNav({ todo }: { todo: boolean }) {
  const path = usePathname();
  const on = (href: string) => path === href || path.startsWith(href + '/');
  const cur = (href: string) => ({ 'aria-current': on(href) ? ('page' as const) : undefined });
  const tone = (href: string) => (on(href) ? 'text-soleil' : 'text-lilas');
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-encre bg-violet pb-[env(safe-area-inset-bottom)] shadow-[inset_0_2px_0_rgba(255,244,227,.13)]">
      <ul className="mx-auto grid max-w-[520px] grid-cols-3">
        <li><Link href="/battles" {...cur('/battles')} className={`${SIDE} ${tone('/battles')}`}><Icon name="ring" size={24} />Battles</Link></li>
        <li className="relative">
          <Link href="/pesee" {...cur('/pesee')} aria-label={todo ? 'Pesée, à faire aujourd’hui' : 'Pesée'} className={`${SIDE} justify-end pb-[7px] ${tone('/pesee')}`}>
            <span className={`absolute -top-[26px] left-1/2 grid size-[62px] -translate-x-1/2 place-items-center rounded-full border-[3px] border-encre ${todo ? 'bg-soleil' : 'bg-[#4A2A78]'}`}
              style={{ boxShadow: 'inset 0 3px 0 rgba(255,255,255,.45), inset 0 -5px 0 rgba(20,10,34,.2), 0 4px 0 #140A22' }}>
              <Sticker name="crochet" size={46} />
              {todo ? <span className="absolute -right-0.5 -top-0.5 size-[18px] rounded-full border-[3px] border-encre bg-magenta" /> : null}
            </span>
            Pesée
          </Link>
        </li>
        <li><Link href="/profil" {...cur('/profil')} className={`${SIDE} ${tone('/profil')}`}><Icon name="user" size={24} />Profil</Link></li>
      </ul>
    </nav>
  );
}
