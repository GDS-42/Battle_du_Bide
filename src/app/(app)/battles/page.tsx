import type { Metadata } from 'next';
import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { requireFighter } from '@/lib/auth';
import { db } from '@/lib/db';
import { weighIns } from '@/lib/db/schema';
import {
  battleStatus, bossFighter, computeState, fighterFor, fightPending, loadBundle, roundOf, sideMembers, sideName, userBattles, warmupLabel, type Bundle, shownWeight, battleToday
} from '@/lib/battles';
import { rewardsFor } from '@/lib/career';
import { roundPairings } from '@/lib/engine/battle';
import { ringFlame } from '@/lib/engine/flame';
import { BOSS_ID, hpAt } from '@/lib/engine/rules';
import { distinctPair } from '@/lib/fighter/bd';
import type { FighterRender } from '@/lib/fighter/types';
import { fighterStyle } from '@/lib/look';
import { Countdown } from '@/components/Countdown';
import { FaceOff } from '@/components/FaceOff';
import { Fighter } from '@/components/Fighter';
import { Portrait } from '@/components/Portrait';
import { HpBar, Icon, RingScene, Ribbon, SectionTitle, Sticker, TopBar } from '@/components/ui';
import { addDays, localDate, now, zonedInstant } from '@/lib/time';

export const metadata: Metadata = { title: 'Mes battles' };
const FORMAT = { duel: 'Duel', tournoi: 'Tournoi', equipes: 'Équipes' } as const;

export default async function BattlesPage() {
  const user = await requireFighter('/battles');
  const at = now();
  const style = await fighterStyle();
  const list = await userBattles(user.id);
  const today = localDate(at, user.timezone);
  const [weighed] = await db.select().from(weighIns).where(and(eq(weighIns.userId, user.id), eq(weighIns.date, today))).limit(1);
  const mine = (await rewardsFor([user.id], at)).get(user.id);

  const cards = (await Promise.all(list.map(async (b) => {
    const bundle = await loadBundle(b.id);
    return bundle ? cardOf(bundle, user.id, at) : null;
  }))).filter((c) => !!c);
  type Card = (typeof cards)[number];
  const look = ({ bundle, state, today: day }: Card, m: Bundle['members'][number]) =>
    fighterFor(m.user, shownWeight(bundle, state, m.userId, day), {}, m.userId === user.id ? mine : null, style);
  const team = (c: Card, sideId: string) => (sideId === BOSS_ID ? [bossFighter({}, style)] : sideMembers(c.bundle, sideId).slice(0, 2).map((m) => look(c, m)));

  const active = cards.filter((c) => c.status === 'active'), warmup = cards.filter((c) => c.status === 'warmup'), finished = cards.filter((c) => c.status === 'finished');

  return (
    <>
      <TopBar kicker={`Salut ${user.name ?? ''}`} title="Mes battles" right={<div className="flex items-center gap-2"><Link href="/aide" aria-label="Comment ça marche ?" className="grid size-11 place-items-center rounded-xl border-2 border-prune bg-violet text-soleil"><Icon name="help" size={22} /></Link><Link href="/battles/nouvelle" aria-label="Nouvelle battle" className="btn btn-soleil min-h-11 px-3 text-base"><Icon name="plus" size={18} /><span className="max-[359px]:hidden">Nouvelle</span></Link></div>} />
      <main className="flex flex-col gap-6 px-4 py-4">
        {!weighed && list.length ? (
          <Link href="/pesee" className="affiche flex items-center gap-3 py-2 pl-2 pr-4">
            <Sticker name="crochet" size={66} />
            <span className="min-w-0 flex-1"><span className="block font-display text-[21px] leading-tight">Ton coup t'attend</span><span className="block text-[14px] leading-snug">Pèse-toi pour charger ton coup de ce soir.</span></span>
            <span className="grid size-11 shrink-0 rotate-180 place-items-center rounded-full border-[3px] border-encre bg-magenta text-white"><Icon name="back" size={20} /></span>
          </Link>
        ) : null}

        {list.length === 0 ? (
          <section className="card overflow-hidden">
            <RingScene height={270} className="border-b-[3px] border-encre">
              <div className="absolute inset-x-0 top-5 text-center"><Ribbon>LE RING EST À TOI</Ribbon></div>
              <div className="bdx-idle absolute bottom-5 left-1/2 h-auto w-auto -translate-x-1/2"><Fighter cfg={fighterFor(user, null, { w: 156 }, mine, style)} /></div>
            </RingScene>
            <div className="flex flex-col gap-3 p-4 text-center">
              <p className="text-[15px] leading-snug">Il ne manque que tes adversaires. Lance une battle et envoie-leur le lien, ou ouvre celui qu'on t'a envoyé.</p>
              <Link href="/battles/nouvelle" className="btn btn-soleil w-full text-[22px]">LANCER UNE BATTLE</Link>
            </div>
          </section>
        ) : null}

        {active.length ? (
          <section className="flex flex-col gap-3">
            <SectionTitle>En cours</SectionTitle>
            {active.map((c) => {
              const { bundle, line, pair, flame, fight } = c, b = bundle.battle;
              const sides = pair ? { a: team(c, pair.me), b: team(c, pair.opp) } : null;
              if (sides?.a[0]?.sprite && sides.b[0]?.sprite) sides.b[0] = { ...sides.b[0], sprite: distinctPair(sides.a[0].sprite, sides.b[0].sprite) };
              return (
                <Link key={b.id} href={`/battles/${b.id}`} className="card block overflow-hidden">
                  <RingScene height={196} flame={flame} voile className="border-b-[3px] border-encre">
                    {sides && pair ? (
                      <>
                        <FaceOff {...sides} w={112} bottom={6} inset={34} />
                        <div className="absolute inset-x-3 top-2.5 grid grid-cols-2 gap-4">
                          <div><HpBar slim max={pair.max} hp={pair.myHp} label={`Toi : ${pair.myHp} PV`} /><div className="stroke-text mt-0.5 flex gap-1 font-display text-[16px]"><span className="text-soleil">{pair.myHp}</span><span className="min-w-0 truncate">{sideName(bundle, pair.me)}</span></div></div>
                          <div className="text-right"><HpBar slim reverse max={pair.max} hp={pair.oppHp} label={`${sideName(bundle, pair.opp)} : ${pair.oppHp} PV`} /><div className="stroke-text mt-0.5 flex justify-end gap-1 font-display text-[16px]"><span className="min-w-0 truncate">{sideName(bundle, pair.opp)}</span><span className="text-soleil">{pair.oppHp}</span></div></div>
                        </div>
                      </>
                    ) : null}
                  </RingScene>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-[20px] leading-tight">{b.name}</div>
                      <div className="text-[13.5px] text-lilas">{FORMAT[b.format]} · {line}</div>
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-encre bg-encre px-3 py-1 text-[13px] font-bold text-soleil">
                      <Icon name={fight ? 'clock' : 'play'} size={15} />
                      {fight ? <Countdown prefix="" target={fight} serverNow={at.getTime()} done="ça cogne !" refresh={false} /> : 'à revoir'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </section>
        ) : null}

        {warmup.length ? (
          <section className="flex flex-col gap-3">
            <SectionTitle>Échauffement</SectionTitle>
            {warmup.map((c) => { const { bundle, line } = c; return (
              <Row key={bundle.battle.id} href={`/battles/${bundle.battle.id}`} title={bundle.battle.name} sub={`${FORMAT[bundle.battle.format]} · ${line}`}>
                <span className="flex shrink-0 -space-x-4">{bundle.members.slice(0, 3).map((m) => <Portrait key={m.userId} cfg={look(c, m)} size={52} />)}</span>
              </Row>
            ); })}
          </section>
        ) : null}

        {finished.length ? (
          <section className="flex flex-col gap-3">
            <SectionTitle>Terminées</SectionTitle>
            {finished.map(({ bundle, line, won }) => (
              <Row key={bundle.battle.id} href={`/battles/${bundle.battle.id}`} title={bundle.battle.name} sub={`${FORMAT[bundle.battle.format]} · ${line}`}>
                <Sticker name={won ? 'ceinture' : 'cloche'} size={54} />
              </Row>
            ))}
          </section>
        ) : null}
      </main>
    </>
  );
}

function Row({ href, title, sub, children }: { href: string; title: string; sub: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="card flex items-center gap-3 px-3 py-2.5">
      {children}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[19px] leading-tight">{title}</span>
        <span className="block text-[13.5px] leading-snug text-lilas">{sub}</span>
      </span>
    </Link>
  );
}

/** Ce que la liste montre d'une battle : son état en une ligne, et le duel du round quand elle est en cours. */
function cardOf(bundle: Bundle, userId: string, at: Date) {
  const b = bundle.battle, status = battleStatus(b, at);
  if (status === 'warmup') return { bundle, state: null, today: battleToday(b, at), status, line: warmupLabel(b, at), pair: null, flame: 0, fight: null, won: false };
  const { state, until, today, input } = computeState(bundle, at);
  const me = state.sides.find((s) => s.members.includes(userId))?.id;
  if (status === 'finished') {
    return { bundle, state, today, status, line: state.champion ? `${sideName(bundle, state.champion)} remporte la ceinture` : 'match nul', pair: null, flame: 0, fight: null, won: !!me && state.champion === me };
  }
  const { round } = roundOf(b, today);
  const rank = until ? state.standings.findIndex((s) => s.sideId === me) + 1 : 0;
  const line = `Round ${round}/${b.rounds}${rank && b.format !== 'duel' ? ` · ${rank}${rank === 1 ? 'er' : 'e'} au classement` : ''}`;
  // Le duel du round, avec ses PV révélés ; avant son premier combat, les barres sont pleines.
  const played = state.rounds[round - 1]?.pairings.find((p) => p.a === me || p.b === me);
  const drawn = roundPairings(state.sides.map((s) => s.id), round - 1).find((p) => p.includes(me ?? ''));
  const pv = (n: number) => Math.round(Math.max(0, n));
  const max = played?.hpMax ?? hpAt(addDays(b.startDate, (round - 1) * 7));
  const pair = !me ? null
    : played ? (played.a === me ? { me, opp: played.b, max, myHp: pv(played.hp.a), oppHp: pv(played.hp.b) } : { me, opp: played.a, max, myHp: pv(played.hp.b), oppHp: pv(played.hp.a) })
    : drawn ? { me, opp: drawn[0] === me ? drawn[1] : drawn[0], max, myHp: max, oppHp: max } : null;
  return {
    bundle, state, today, status, line, pair, flame: ringFlame(input, today).level,
    fight: fightPending(b, today, at) ? zonedInstant(today, b.fightTime, b.timezone).getTime() : null, won: false
  };
}
