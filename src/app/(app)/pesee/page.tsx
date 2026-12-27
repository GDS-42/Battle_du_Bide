import type { Metadata } from 'next';
import Link from 'next/link';
import { and, desc, eq, lt } from 'drizzle-orm';
import { requireFighter } from '@/lib/auth';
import { db } from '@/lib/db';
import { weighIns } from '@/lib/db/schema';
import { displayName, endDateOf, fighterFor, fightPending, loadBundle, roundOf, wordOfDay } from '@/lib/battles';
import { rewardsFor } from '@/lib/career';
import { fighterStyle } from '@/lib/look';
import { liveBattles } from '@/lib/weighin';
import { dayName, localDate, now, zonedInstant } from '@/lib/time';
import { Icon, RingScene, TopBar } from '@/components/ui';
import { RULES } from '@/lib/engine/rules';
import { sportToday } from '@/lib/sport-log';
import { Countdown } from '@/components/Countdown';
import { Fighter } from '@/components/Fighter';
import { SportBox } from '@/components/SportBox';
import { WeighForm } from './WeighForm';

export const metadata: Metadata = { title: 'Pesée du matin' };

export default async function PeseePage() {
  const user = await requireFighter('/pesee');
  const at = now();
  const today = localDate(at, user.timezone);
  const [existing] = await db.select().from(weighIns).where(and(eq(weighIns.userId, user.id), eq(weighIns.date, today))).limit(1);
  const [prev] = await db.select().from(weighIns).where(and(eq(weighIns.userId, user.id), lt(weighIns.date, today))).orderBy(desc(weighIns.date)).limit(1);
  const [live, sport] = await Promise.all([liveBattles(user.id), sportToday(user, at)]);

  // Contexte des battles du jour : rivaux déjà pesés, heure du combat, photo demandée ?
  const rivals: string[] = [];
  const late: string[] = [];
  let photo = false;
  let ctx: { round: number; day: number; fightTime: string } | null = null;
  let nextFight: number | null = null; // prochain combat de ce soir encore à venir
  for (const b of live) {
    const inFight = today >= b.startDate && today <= endDateOf(b);
    if (b.photoProof) photo = true;
    if (!inFight) continue;
    if (!fightPending(b, today, at)) late.push(b.name);
    else nextFight = Math.min(nextFight ?? Infinity, zonedInstant(today, b.fightTime, b.timezone).getTime());
    const bundle = await loadBundle(b.id);
    if (!bundle) continue;
    ctx ??= { ...roundOf(b, today), fightTime: b.fightTime };
    for (const m of bundle.members) {
      if (m.userId !== user.id && bundle.weighIns.some((w) => w.userId === m.userId && w.date === today)) rivals.push(displayName(m.user));
    }
  }
  const editable = existing ? at < existing.editableUntil : true;
  const kicker = `${dayName(today).toUpperCase()}${ctx ? ` · ROUND ${ctx.round} · JOUR ${ctx.day}` : live.length ? ' · ÉCHAUFFEMENT' : ''}`;

  const locked = !!existing && !editable;
  const reward = (await rewardsFor([user.id], at)).get(user.id);
  // Au vestiaire : il arme son poing en attendant la pesée, il fête quand elle est faite.
  const fighter = fighterFor(user, existing?.weight ?? prev?.weight, { w: locked ? 172 : 184, spritePose: locked ? 'victoire' : 'elan' }, reward, await fighterStyle());

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <TopBar kicker={kicker} title="Pesée du matin" right={<Link href="/aide#quand-se-peser" aria-label="Quand me peser ? Mode d'emploi" className="grid size-11 place-items-center rounded-xl border-2 border-prune bg-violet text-soleil"><Icon name="help" size={22} /></Link>} />
      <RingScene place="vestiaire" height={228} className="border-b-[5px] border-encre">
        <div className="absolute -bottom-2 left-0"><div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={fighter} /></div></div>
        <div className="bulle absolute left-[44%] right-4 top-8 py-2.5">
          <span className="block break-words font-display text-[21px] leading-[1.1]">{locked ? <>C’est fait, {displayName(user)} !</> : existing ? 'Une erreur ? On corrige.' : <>Ton coup t’attend, {displayName(user)} !</>}</span>
          <span className="mt-1 block text-[13.5px] leading-snug">
            {locked ? 'Reviens demain matin.'
              : existing ? 'Possible pendant 10 minutes.'
              : nextFight !== null ? <><Countdown className="font-bold" prefix="Combat dans" target={nextFight} serverNow={at.getTime()} done="C'est l'heure du combat !" />.</>
              : 'Au réveil, c’est l’idéal.'}
          </span>
        </div>
      </RingScene>
      <WeighForm
        initial={existing?.weight ?? prev?.weight ?? 75}
        last={prev?.weight ?? null}
        existing={existing ? { weight: existing.weight, editable } : null}
        rivals={[...new Set(rivals)]}
        fightTime={ctx?.fightTime ?? null}
        late={late}
        photoWord={photo ? wordOfDay(today) : null}
        noBattle={!live.length}
      />
      <div className="px-4 pb-6"><SportBox done={sport.row?.kind ?? null} canCancel={sport.canCancel} counts={sport.counts} damage={RULES.SPORT_DAMAGE} /></div>
    </main>
  );
}
