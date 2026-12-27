import type { Metadata } from 'next';
import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { requireFighter } from '@/lib/auth';
import { db } from '@/lib/db';
import { weighIns } from '@/lib/db/schema';
import { displayName, endDateOf, fighterFor, fightPending, loadBundle, previewFor, superState } from '@/lib/battles';
import { armSuper } from '@/app/actions/battle';
import { BADGES } from '@/lib/engine/badges';
import { RULES } from '@/lib/engine/rules';
import { stageLabel, bmi, bmiView, stepOfStage } from '@/lib/engine/silhouette';
import { lastBoost } from '@/lib/boost-log';
import { rewardsFor } from '@/lib/career';
import { fighterStyle } from '@/lib/look';
import { personalSeries } from '@/lib/progress';
import { sportToday } from '@/lib/sport-log';
import { liveBattles } from '@/lib/weighin';
import { localDate, now, prettyDate, zonedInstant } from '@/lib/time';
import { Countdown } from '@/components/Countdown';
import { Fighter } from '@/components/Fighter';
import { SportBox } from '@/components/SportBox';
import { WeightChart } from '@/components/WeightChart';
import { BmiTarget, chartTarget } from '@/components/BmiTarget';
import { Burst, Gauge, Icon, RingScene, Ribbon, SectionTitle, Sticker, TopBar } from '@/components/ui';
import type { StickerName } from '@/lib/art';
import { CoupFx } from './CoupFx';

export const metadata: Metadata = { title: 'Coup chargé' };
const fmt = (n: number, d = 1) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const STAGE_K: Record<string, number> = { S1: 1, S2: 0.8, S3: 0.6, S4: 0.4, S5: 0.2, S6: 0 };

export default async function CoupPage({ searchParams }: { searchParams: Promise<{ transfo?: string; corrige?: string; badges?: string }> }) {
  const sp = await searchParams;
  const user = await requireFighter('/pesee/coup');
  const style = await fighterStyle();
  const at = now();
  const today = localDate(at, user.timezone);
  const [wi] = await db.select().from(weighIns).where(and(eq(weighIns.userId, user.id), eq(weighIns.date, today))).limit(1);
  if (!wi) redirect('/pesee');
  const g = await personalSeries(user.id, today);
  const reward = (await rewardsFor([user.id], at)).get(user.id);
  const [live, sport, help] = await Promise.all([liveBattles(user.id), sportToday(user, at), lastBoost(user.id)]);
  const [from, to] = (sp.transfo ?? '').split('-');
  const transfo = STAGE_K[from] !== undefined && STAGE_K[to] !== undefined ? { from, to } : null;
  const newBadges = (sp.badges ?? '').split(',').map((k) => BADGES.find((x) => x.key === k)).filter((x) => !!x);
  const delta = g.trend !== null && g.prevTrend !== null ? g.trend - g.prevTrend : null;
  // IMC en clair et prochain palier (le joueur est seul à voir cet écran).
  const view = bmiView(g.trend, g.firstWeight, user.heightCm);
  // Transformation vers une silhouette plus fine : le palier d'IMC qui vient d'être franchi.
  const stepDone = transfo && STAGE_K[to] < STAGE_K[from] ? stepOfStage(to) : null;

  const cards = [];
  for (const b of live) {
    const bundle = await loadBundle(b.id);
    if (!bundle) continue;
    const inFight = today >= b.startDate && today <= endDateOf(b);
    const p = inFight ? previewFor(bundle, user.id, today) : null;
    const sup = superState(bundle, user.id, at);
    const rivals = bundle.members.filter((m) => m.userId !== user.id);
    const rivalsDone = rivals.filter((m) => bundle.weighIns.some((w) => w.userId === m.userId && w.date === today)).map((m) => displayName(m.user));
    cards.push({ b, p, sup, rivals, rivalsDone });
  }
  const first = cards.find((c) => c.p?.attack.weighed);
  const total = first?.p?.attack.total ?? 0;
  const big = !!first?.p && (first.p.attack.crochet > 0 || first.p.attack.super > 0);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <TopBar back="/pesee" kicker={sp.corrige ? 'PESÉE CORRIGÉE' : 'PESÉE ENREGISTRÉE'} title="Coup chargé" />
      <CoupFx big={big} />

      <RingScene height={330} flame={big ? 2 : 1} voile className="border-b-[5px] border-encre">
        <div className="absolute left-4 top-4 z-10"><Ribbon>{transfo ? 'TRANSFORMATION !' : first?.p ? 'COUP CHARGÉ !' : live.length ? 'ÉCHAUFFEMENT' : 'PESÉE OK'}</Ribbon></div>
        {transfo && style === 'bd' ? (
          // Combattants dessinés : leur corps ne change pas. La transformation est montrée par deux silhouettes
          // unies (avant → après), calculées comme toujours à partir du poids réel, à côté du combattant qui fête.
          <div className="absolute inset-x-3 bottom-10 flex items-end justify-center gap-1">
            <div className="opacity-60" style={{ filter: 'brightness(2.6) saturate(.7)' }}><Fighter cfg={{ ...fighterFor(user, null), k: STAGE_K[from], w: 78, ghost: true }} /></div>
            <Icon name="zap" size={26} className="mb-14 text-soleil" />
            <div style={{ filter: 'brightness(3.4) saturate(.6)' }}><Fighter cfg={{ ...fighterFor(user, null), k: STAGE_K[to], w: 78, ghost: true }} title={`Silhouette ${from} → ${to}`} /></div>
            <Fighter cfg={fighterFor(user, g.trend ?? wi.weight, { w: 120, spritePose: 'victoire' }, reward, style)} title={displayName(user)} />
          </div>
        ) : transfo ? (
          <div className="absolute inset-x-4 bottom-10 flex items-end justify-center gap-2">
            <div className="opacity-60"><Fighter cfg={{ ...fighterFor(user, null), k: STAGE_K[from], w: 120, ghost: true }} /></div>
            <Icon name="zap" size={36} className="mb-24 text-soleil" />
            <Fighter cfg={{ ...fighterFor(user, null), k: STAGE_K[to], w: 150, pose: 'punch' }} title={`Silhouette ${to}`} />
          </div>
        ) : (
          <>
            <div className="absolute bottom-3 left-1"><div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={fighterFor(user, g.trend ?? wi.weight, { w: 206, pose: first?.p?.attack.total ? 'punch' : 'guard' }, reward, style)} title={displayName(user)} /></div></div>
            {first?.p ? (
              <div className="absolute right-3 top-9 origin-center animate-pop"><Burst text={`${Math.round(total)} PV`} sub="CHARGÉS" color={big ? '#FFD23D' : '#FFF4E3'} /></div>
            ) : null}
          </>
        )}
      </RingScene>

      <section className="flex flex-col gap-4 px-4 py-5">
        {newBadges.map((bd) => (
          <Link key={bd.key} href="/profil#badges" className="affiche flex animate-rise items-center gap-3 px-3 py-2.5">
            <Sticker name={bd.art} size={84} />
            <span className="min-w-0">
              <span className="block text-[12.5px] font-bold">Nouveau badge</span>
              <span className="block font-display text-[24px] leading-tight">{bd.name}</span>
              <span className="block text-[13px]">{bd.how}</span>
            </span>
          </Link>
        ))}
        {transfo ? (
          <div className="affiche flex flex-col gap-1 px-4 py-3">
            <div className="font-display text-[24px] leading-tight">Silhouette {from} → {to} !</div>
            {stepDone ? (
              <p className="text-[15px] leading-snug">
                <b>Palier IMC {stepDone} franchi.</b>{' '}
                {view?.step ? <>Prochain : IMC {view.step.bmi}, à {fmt(view.step.weight)}&nbsp;kg.</> : view && !view.low ? <>Forme équilibrée : l'objectif est maintenant de tenir.</> : null}
              </p>
            ) : null}
            <p className="text-[14px]">{style === 'bd' ? 'Ta silhouette suit ta tendance réelle.' : 'Ton combattant suit ta tendance réelle.'}{stepDone && live.length ? ' Tes rivaux viennent d\'être prévenus.' : ''}</p>
          </div>
        ) : null}

        <SportBox done={sport.row?.kind ?? null} canCancel={sport.canCancel} counts={sport.counts} damage={RULES.SPORT_DAMAGE} />

        {cards.map(({ b, p, sup, rivals, rivalsDone }) => (
          <div key={b.id} className="card flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <h2 className="titre min-w-0 max-w-full"><span className="truncate">{b.name}</span></h2>
              <span className="shrink-0 text-[13px] text-lilas">
                {today < b.startDate ? `début ${prettyDate(b.startDate, false)}`
                  : fightPending(b, today, at) ? <Countdown prefix="verdict dans" target={zonedInstant(today, b.fightTime, b.timezone).getTime()} serverNow={at.getTime()} />
                  : 'combat joué'}
              </span>
            </div>
            {!p || !p.attack.weighed ? (
              <p className="text-sm text-lilas">
                {today < b.startDate
                  ? `Échauffement : tes pesées d'ici le ${prettyDate(b.startDate)} fixent ton poids de départ.`
                  : `Pesée après l'heure du combat (${b.fightTime}) : ${p?.attack.off ? 'ton jab est parti tout seul,' : 'pas de coup ce soir, mais'} ta série continue${p && p.combo > 1 ? ` (combo ×${p.combo})` : ''} et ta tendance est à jour. Demain, pèse-toi avant ${b.fightTime} !`}
              </p>
            ) : (
              <>
                <Line art="jab" k="Jab" d={`Pesée du jour · combo ×${p.combo}`} v={p.attack.jab} />
                <Line art="crochet" k="Crochet" d={p.attack.crochet > 0 ? `Tendance −${fmt(p.attack.crochetPct, 2)} %, nouveau plus bas du round${p.attack.boost ? `, coup de pouce +${p.attack.boost} %` : ''}` : p.attack.flagged ? 'Pesée inhabituelle : à confirmer demain' : 'Bloqué : la tendance n’a pas battu ton plus bas du round'} v={p.attack.crochet} dim={p.attack.crochet === 0} />
                {p.attack.sport > 0 ? <Line art="uppercut" k="Uppercut" d="Ta séance de sport" v={p.attack.sport} /> : null}
                {p.attack.super > 0 ? <Line art="eclair" k="Super" d={`« ${user.superMove || 'Le Super Coup'} »`} v={p.attack.super} /> : null}
                <div className="flex items-end justify-between gap-3 border-t-2 border-prune pt-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] text-lilas">Jauge de super</span>
                    <Gauge value={Math.min(RULES.SUPER_MAX, p.gauge)} max={RULES.SUPER_MAX} />
                  </div>
                  <div className="flex items-center gap-1.5 text-[14px]"><Sticker name="bouclier" size={26} /><span>Gardes <b className="text-soleil">{p.garde}</b>{p.attack.gardeUsed ? <span className="text-lilas"> (une hier)</span> : null}</span></div>
                </div>
                {sup.armed ? <Ribbon color="#E8287C">SUPER ARMÉ POUR CE SOIR</Ribbon> : sup.ready ? (
                  <form action={armSuper}>
                    <input type="hidden" name="battleId" value={b.id} />
                    <button className="btn btn-magenta w-full flex-col gap-0 py-2 text-[18px]">DÉCLENCHER MON SUPER CE SOIR
                      <span className="font-sans text-[13px] font-bold normal-case">« {user.superMove || 'Le Super Coup'} » · +{RULES.SUPER_DAMAGE} PV</span>
                    </button>
                  </form>
                ) : null}
              </>
            )}
            <p className="text-sm">
              {rivalsDone.length ? <><b>{rivalsDone.join(', ')}</b> {p ? `${rivalsDone.length > 1 ? 'ont' : 'a'} chargé ${rivalsDone.length > 1 ? 'leur' : 'son'} coup.` : `${rivalsDone.length > 1 ? 'se sont' : "s'est"} pesé ce matin.`}</> : rivals.length ? <span className="text-lilas">Tes rivaux ne se sont pas encore pesés.</span> : <span className="text-lilas">En attente d'adversaires : partage le lien d'invitation.</span>}
            </p>
            <Link href={`/battles/${b.id}`} className="btn btn-violet min-h-12 text-base">VOIR LE RING</Link>
          </div>
        ))}

        {/* Proposé tant que le joueur n'a pas répondu, même « non merci ». */}
        {!help ? (
          <Link href="/profil#coup-de-pouce" className="card-line flex items-center gap-3 px-3 py-2.5">
            <Sticker name="gants" size={46} />
            <span className="min-w-0 flex-1 text-[14px] leading-snug"><b>40 ans passés ? Assis toute la journée ?</b> Prends ton coup de pouce : tes crochets cogneront plus fort.</span>
            <Icon name="back" size={16} className="rotate-180 text-lilas" />
          </Link>
        ) : null}

        <div className="mt-2 flex flex-col gap-2.5">
          <SectionTitle right={<Link href="/profil#courbe" className="-my-3 flex min-h-11 items-center font-bold text-soleil underline">Toute ma courbe</Link>}>Ta tendance</SectionTitle>
          <div className="card flex flex-col gap-1 p-4">
          <div className="font-sans text-[28px] font-black italic">{g.trend !== null ? `${fmt(g.trend, 2)} kg` : '—'}
            {delta !== null ? <span className="ml-2 text-[15px] not-italic text-lilas">{Math.abs(delta) < 0.005 ? 'stable' : `${delta < 0 ? '−' : '+'}${fmt(Math.abs(delta), 2)} kg`}</span> : null}</div>
          <WeightChart days={g.days} target={chartTarget(view)} record={!view || !!view.step} />
          <p className="text-[13px] text-lilas">La balance fait du yo-yo ; ta tendance lisse les écarts.{view ? '' : ` ${stageLabel(bmi(g.trend, user.heightCm))}.`}</p>
          {view ? <div className="mt-2 border-t-2 border-prune pt-3"><BmiTarget view={view} start={g.firstWeight} /></div> : null}
          </div>
        </div>
        {!live.length ? <Link href="/battles/nouvelle" className="btn btn-soleil w-full text-[22px]">LANCER UNE BATTLE</Link> : null}
      </section>
    </main>
  );
}

function Line({ art, k, d, v, dim = false }: { art: StickerName; k: string; d: string; v: number; dim?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Sticker name={art} size={46} off={dim} />
      <div className={`flex min-w-0 flex-1 flex-col ${dim ? 'opacity-75' : ''}`}>
        <span className="font-display text-[19px] leading-tight">{k}</span>
        <span className="text-[13px] leading-snug text-lilas">{d}</span>
      </div>
      <span className={`shrink-0 font-sans text-[24px] font-black italic ${dim ? 'text-lilas' : 'text-soleil'}`}>{dim ? '0' : `+${Math.round(v)}`}</span>
    </div>
  );
}
