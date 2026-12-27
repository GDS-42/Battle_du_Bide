import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireFighter } from '@/lib/auth';
import type { StickerName } from '@/lib/art';
import { bossFighter, engineInput, fighterFor, loadBundle, revealedUntil, roundRecapFor, sideMembers, sideName } from '@/lib/battles';
import { rewardsFor } from '@/lib/career';
import { ringFlame } from '@/lib/engine/flame';
import { FEAT_LABELS, resultLabel, showsKoScore, trendLabel, type RoundFeat } from '@/lib/engine/recap';
import { BOSS_ID, hpAt, RULES } from '@/lib/engine/rules';
import { distinctPair, poseFor } from '@/lib/fighter/bd';
import type { FighterRender } from '@/lib/fighter/types';
import { fighterStyle } from '@/lib/look';
import { addDays, now } from '@/lib/time';
import { shortDate } from '@/lib/weight-chart';
import { BD_FRAME } from '@/components/BdFighter';
import { FaceOff } from '@/components/FaceOff';
import { Fighter } from '@/components/Fighter';
import { Portrait } from '@/components/Portrait';
import { ShareRound } from '@/components/ShareRound';
import { HpBar, Icon, RingScene, SectionTitle, Sticker, TopBar } from '@/components/ui';

export const metadata: Metadata = { title: 'Bilan du round' };

/** Vignette de chaque exploit : la même que celle du badge correspondant. */
const FEAT_ART: Record<RoundFeat, StickerName> = { perfect: 'flamme', ko: 'etoiles', boss: 'masque', comeback: 'tabouret', super: 'eclair' };
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

export default async function RoundPage({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n: raw } = await params;
  const n = Number(raw);
  const user = await requireFighter(`/battles/${id}/round/${raw}`);
  const bundle = await loadBundle(id);
  if (!bundle) notFound();
  const b = bundle.battle;
  if (!bundle.members.some((m) => m.userId === user.id)) redirect(`/b/${b.code}`);
  const at = now();
  const r = roundRecapFor(bundle, user.id, n, at);
  if (!r) redirect(`/battles/${id}`);

  const style = await fighterStyle();
  const until = revealedUntil(b, at)!;
  const label = resultLabel(r);
  const me = sideName(bundle, r.mySide), opp = sideName(bundle, r.oppSide);
  const lastDay = until < r.endDate ? until : r.endDate;
  const hasNext = n < b.rounds && until >= addDays(r.endDate, 1);
  // Score aux K.O. du round, quand il y en a eu (le duel reprend barres pleines le lendemain d'un K.O.).
  const koScore = showsKoScore(r) ? `K.O. ${r.kos.me} – ${r.kos.opp}` : null;
  const score = `${me} ${r.hp.me} PV, ${opp} ${r.hp.opp} PV${koScore ? ` (${koScore})` : ''}`;
  const text = r.result === 'pending'
    ? `Round ${r.round} de « ${b.name} » : ${score}. À suivre sur Battle du Bide !`
    : `Round ${r.round} de « ${b.name} » : ${score}. Que le meilleur perde !`;

  // Les deux camps en image ; deux allures identiques seraient indiscernables, celle d'en face change de teinte.
  const rewards = await rewardsFor(bundle.members.map((m) => m.userId), at);
  const teamOf = (sideId: string): FighterRender[] => (sideId === BOSS_ID ? [bossFighter({}, style)]
    : sideMembers(bundle, sideId).slice(0, 2).map((m) => fighterFor(m.user, bundle.weighIns.filter((w) => w.userId === m.userId && w.date <= lastDay).at(-1)?.weight, {}, rewards.get(m.userId), style)));
  const mine = teamOf(r.mySide), theirs = teamOf(r.oppSide);
  if (mine[0]?.sprite && theirs[0]?.sprite) theirs[0] = { ...theirs[0], sprite: distinctPair(mine[0].sprite, theirs[0].sprite) };
  // Le ring tel qu'il était à la fin du round, avec la flamme de ce soir-là.
  const flame = ringFlame(engineInput(bundle), lastDay).level;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col overflow-x-clip">
      <TopBar back={`/battles/${id}`} kicker={b.name} title={`Bilan du round ${r.round}`} />

      <section aria-label={`Résultat du round : ${label.text}`} className="relative">
        <RingScene height={420} flame={flame} voile className="border-b-[5px] border-encre">
          {r.result === 'win' || r.result === 'loss'
            ? <Finish winner={r.result === 'win' ? mine : theirs} loser={r.result === 'win' ? theirs : mine} side={r.result === 'win' ? 'left' : 'right'} ko={r.ko} />
            : <FaceOff a={mine} b={theirs} w={204} bottom={44} />}
          <div className="absolute inset-x-0 top-0 px-3 pt-3">
            <div className="grid grid-cols-[1fr_54px_1fr] items-center gap-1.5">
              <HpBar max={r.hpMax} hp={r.hp.me} label={`${me} : ${r.hp.me} PV`} />
              <div className="z-10 -my-2 grid size-[54px] place-content-center place-items-center rounded-full border-[3px] border-encre bg-rouge leading-none shadow-[0_0_0_2px_#FFF4E3]">
                <span className="font-display text-[12px]">ROUND</span><span className="font-sans text-[22px] font-black italic text-soleil">{r.round}</span>
              </div>
              <HpBar max={r.hpMax} hp={r.hp.opp} reverse label={`${opp} : ${r.hp.opp} PV`} />
            </div>
            <div className="stroke-text mt-2 flex items-baseline justify-between gap-2 font-display text-[20px] leading-none">
              <span className="flex min-w-0 items-baseline gap-1.5"><span className="font-sans text-[25px] font-black italic text-soleil">{r.hp.me}</span><span className="min-w-0 truncate">{me}</span></span>
              {koScore ? <span className="shrink-0 text-[16px] text-soleil" aria-label={`K.O. marqués dans le round : ${me} ${r.kos.me}, ${opp} ${r.kos.opp}`}>{koScore}</span> : null}
              <span className="flex min-w-0 items-baseline justify-end gap-1.5"><span className="min-w-0 truncate">{opp}</span><span className="font-sans text-[25px] font-black italic text-soleil">{r.hp.opp}</span></span>
            </div>
          </div>
        </RingScene>
        {/* Le verdict, à cheval sur le bord du ring */}
        <div className="absolute inset-x-0 -bottom-7 z-10 -rotate-3 animate-rise whitespace-nowrap text-center">
          <span className={`extrude italic ${label.text.length > 10 ? 'text-[min(36px,9.2vw)]' : 'text-[min(64px,16.4vw)]'}`} style={{ color: label.color }}>{label.text}</span>
        </div>
      </section>

      <div className="flex flex-col gap-8 px-4 pb-6 pt-12">
        {r.result === 'pending' ? (
          <p className="-mb-3 text-center text-[15px] leading-snug">
            Round en cours : <b className="text-soleil">{plural(r.days, 'soir')} sur 7 joué{r.days > 1 ? 's' : ''}</b>.
            {r.resuming ? ` Le duel reprend au prochain combat, ${r.hpMax} PV partout.` : ''}
          </p>
        ) : null}

        {/* Ce qu'il y a à fêter : le plus gros coup, et les exploits s'il y en a */}
        <section aria-label="Temps forts" className="affiche flex flex-col gap-3 px-4 pb-4 pt-3">
          {r.bestHit ? (
            <div className="flex items-center gap-2">
              <Sticker name="crochet" size={108} className="-ml-3 -mt-6 -rotate-6 max-[359px]:w-[84px]" />
              <div className="min-w-0 flex-1 font-display text-[20px] leading-tight">Ton plus gros coup</div>
              <div className="shrink-0 font-sans text-[min(54px,13.5vw)] font-black italic leading-none tracking-tight">{r.bestHit}<span className="text-[22px]"> PV</span></div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Sticker name="tabouret" size={84} />
              <p className="font-display text-[18px] leading-tight">Aucun coup parti cette semaine : le ring t'attend, les gants sont prêts.</p>
            </div>
          )}
          {r.feats.length ? (
            <ul aria-label="Exploits du round" className="flex flex-wrap justify-evenly gap-x-2 gap-y-3 border-t-[3px] border-dotted border-encre/35 pt-3">
              {r.feats.map((f) => (
                <li key={f} className={r.feats.length > 1 ? 'flex w-[29%] flex-col items-center gap-1 text-center text-[13px] font-bold leading-tight' : 'flex items-center gap-2 font-display text-[18px] leading-tight'}><Sticker name={FEAT_ART[f]} size={70} />{FEAT_LABELS[f]}</li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle right={`${shortDate(r.startDate)} – ${shortDate(r.endDate)}`}>Ta semaine</SectionTitle>
          <div className="card flex flex-col gap-4 p-4">
            <div>
              <div className="flex items-baseline justify-between gap-2 text-[15px] font-bold">
                <span>Pesées à l'heure</span>
                <span className="font-sans text-[24px] font-black italic leading-none text-soleil">{r.weighIns}/{Math.max(r.days, r.weighIns)}</span>
              </div>
              <div className="mt-1.5 grid -skew-x-[16deg] grid-cols-7 gap-1.5 px-1" aria-hidden>
                {Array.from({ length: 7 }, (_, i) => <span key={i} className={`h-[16px] border-2 ${i < r.weighIns ? 'border-encre' : 'border-prune bg-encre'}`} style={i < r.weighIns ? { background: 'linear-gradient(180deg,#FFF0A8 0 34%,#FFD23D 34% 78%,#F0B020 78%)' } : undefined} />)}
              </div>
            </div>
            <Duel me={r.damage.me} opp={r.damage.opp} />
            <dl className="grid grid-cols-3 border-t-2 border-prune pt-3">
              <Figure art="crochet" k={r.crochets > 1 ? 'Crochets' : 'Crochet'} v={String(r.crochets)} />
              <Figure art="flamme" k="Combo" v={`×${r.combo}`} />
              <Figure art="marches" k="Tendance" v={trendLabel(r.lossPct)} good={r.lossPct !== null && r.lossPct > 0} />
            </dl>
          </div>
          {r.supers || r.sports || r.off || r.late ? (
            <ul className="mt-1 flex flex-col gap-2.5">
              {r.supers ? <Moment art="eclair" title={user.superMove ? `« ${user.superMove} »` : 'Super déclenché'}>Ton super est parti {r.supers > 1 ? `${r.supers} fois` : 'une fois'}. Les cordes en tremblent encore.</Moment> : null}
              {r.sports ? <Moment art="uppercut" title={plural(r.sports, 'séance') + ' de sport'}>+{r.sports * RULES.SPORT_DAMAGE} PV glissés dans tes gants.</Moment> : null}
              {r.off ? <Moment art="hamac" title={`${r.off} jour${r.off > 1 ? 's' : ''} off`}>Ton jab est parti tout seul, comme un grand.</Moment> : null}
              {r.late ? <Moment art="reveil" title={`${plural(r.late, 'pesée')} après la cloche`}>Trop tard pour frapper plein pot, mais ta série a tenu.</Moment> : null}
            </ul>
          ) : null}
        </section>

        {(r.rank !== null && r.ranked > 2) || r.complete ? (
          <section className="flex flex-col gap-3">
            <SectionTitle>La suite</SectionTitle>
            <div className="card flex flex-col divide-y-2 divide-prune/60 px-3">
              {r.rank !== null && r.ranked > 2 ? (
                <div className="flex items-center gap-3 py-2.5">
                  <span className="grid w-[62px] shrink-0 place-items-center"><Sticker name={(['or', 'argent', 'bronze'] as const)[r.rank - 1] ?? 'coupe'} size={58} /></span>
                  <div className="min-w-0">
                    <div className="font-display text-[19px] leading-tight">{r.rank}{r.rank === 1 ? 'er' : 'e'} sur {r.ranked} au classement</div>
                    <div className="text-[13.5px] text-lilas">{r.complete ? 'à l’issue de ce round' : 'pour l’instant'}</div>
                  </div>
                </div>
              ) : null}
              {r.complete && r.nextOpponent ? (
                <div className="flex items-center gap-3 py-2.5">
                  <Portrait cfg={teamOf(r.nextOpponent)[0]} size={62} />
                  <div className="min-w-0">
                    <div className="font-display text-[19px] leading-tight">Prochain round : {sideName(bundle, r.nextOpponent)}</div>
                    <div className="text-[13.5px] leading-snug text-lilas">Les barres de vie repartent à {hpAt(addDays(r.endDate, 1))} PV.</div>
                  </div>
                </div>
              ) : null}
              {r.complete && !r.nextOpponent ? (
                <Link href={`/battles/${id}`} className="flex items-center gap-3 py-2.5">
                  <Sticker name="ceinture" size={62} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[19px] leading-tight">Découvre le champion</span>
                    <span className="block text-[13.5px] text-lilas">C'était le dernier round.</span>
                  </span>
                  <Icon name="back" size={18} className="rotate-180 text-soleil" />
                </Link>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-3">
          <SectionTitle>À montrer aux copains</SectionTitle>
          <div className="flex items-center gap-5 pl-1">
            <a href={`/battles/${id}/round/${n}/carte`} target="_blank" rel="noopener" className="w-[136px] shrink-0 -rotate-3" aria-label="Voir l'image en grand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/battles/${id}/round/${n}/carte`} alt={`Carte du round ${r.round} : ${me} ${r.hp.me} PV, ${opp} ${r.hp.opp} PV`} width={1080} height={1350}
                className="w-full rounded-xl border-[3px] border-encre shadow-[0_0_0_3px_#FFF4E3,0_7px_0_3px_#140A22]" loading="lazy" />
            </a>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <p className="text-[14px] leading-snug text-lilas">L'image montre les PV, ta série et ta tendance en % : jamais tes kilos.</p>
              <ShareRound imageUrl={`/battles/${id}/round/${n}/carte`} filename={`battle-du-bide-round-${r.round}.png`} text={text} />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-3">
          <Link href={`/battles/${id}/combat/${lastDay}`} className="btn btn-violet w-full px-3 text-[17px]"><Icon name="play" size={18} /> Revoir le dernier combat</Link>
          {n > 1 || hasNext ? (
            <nav className="grid grid-cols-2 gap-2" aria-label="Autres rounds">
              {n > 1 ? <Link className="btn btn-ghost min-h-12 px-3 text-base" href={`/battles/${id}/round/${n - 1}`}><Icon name="back" size={16} />Round {n - 1}</Link> : <span />}
              {hasNext ? <Link className="btn btn-ghost min-h-12 px-3 text-base" href={`/battles/${id}/round/${n + 1}`}>Round {n + 1}<Icon name="back" size={16} className="rotate-180" /></Link> : null}
            </nav>
          ) : null}
        </div>
      </div>
    </main>
  );
}

/**
 * Fin de round : le vainqueur lève les bras, en grand, dans les rayons d'une page de BD. Le battu titube derrière lui ;
 * si le round s'est joué aux K.O., il gît au tapis, devant. Mon camp reste à gauche, sous sa barre de vie.
 */
function Finish({ winner, loser, side, ko }: { winner: FighterRender[]; loser: FighterRender[]; side: 'left' | 'right'; ko: boolean }) {
  const other = side === 'left' ? 'right' : 'left';
  const at = (s: 'left' | 'right', x: number, bottom: number, z: number): React.CSSProperties => ({ [s]: x, bottom, zIndex: z });
  return (
    <div className="absolute inset-0 isolate overflow-hidden" aria-hidden>
      <div className="absolute size-[560px]" style={{ ...at(side, -150, -60, 0), background: 'repeating-conic-gradient(from 4deg, rgba(255,210,61,.62) 0 7deg, transparent 7deg 18deg)', maskImage: 'radial-gradient(circle, #000 22%, transparent 66%)' }} />
      {winner[1] ? <div className="absolute" style={{ ...at(side, -52, 58, 1), filter: 'brightness(.8)' }}><Fighter cfg={{ ...winner[1], spritePose: 'victoire', flip: side === 'right', w: 176 }} /></div> : null}
      <div className="absolute" style={at(side, winner[1] ? 44 : 14, 40, 3)}>
        <div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={{ ...winner[0], spritePose: 'victoire', flip: side === 'right', w: 204 }} /></div>
      </div>
      {loser.map((cfg, i) => {
        // Au tapis, le dessin déborde de son cadre : on le cale sur sa vraie largeur, pour ne pas lui couper la tête.
        const span = ko && cfg.sprite ? poseFor(cfg.sprite.who, 'ko').meta.w / BD_FRAME.w : 1;
        const w = ko ? Math.round(Math.min(186, 230 / span)) - i * 24 : 178 - i * 24;
        const x = ko ? Math.round((w * (span - 1)) / 2) + (i ? 46 : 4) : i ? -56 : -6;
        return (
          <div key={i} className="absolute" style={{ ...at(other, x, ko ? (i ? 66 : 26) : i ? 66 : 56, ko ? (i ? 2 : 4) : i ? 1 : 2), filter: i ? 'brightness(.8)' : undefined }}>
            <Fighter cfg={{ ...cfg, pose: 'hurt', spritePose: ko ? 'ko' : 'touche', flip: side === 'left', w }} />
          </div>
        );
      })}
    </div>
  );
}

/** Les PV infligés et encaissés du round, en tir à la corde. */
function Duel({ me, opp }: { me: number; opp: number }) {
  const share = me + opp ? (me / (me + opp)) * 100 : 50;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[14px] font-bold">
        <span><span className="font-sans text-[24px] font-black italic leading-none text-soleil">{me}</span> PV infligés</span>
        <span>encaissés <span className="font-sans text-[24px] font-black italic leading-none text-[#FF7FB2]">{opp}</span></span>
      </div>
      <div className="mt-1.5 flex h-[18px] -skew-x-[16deg] overflow-hidden border-[3px] border-encre bg-magenta" aria-hidden>
        <span className="border-r-[3px] border-encre" style={{ width: `${share}%`, background: 'linear-gradient(180deg,#FFF0A8 0 34%,#FFD23D 34% 78%,#F0B020 78%)' }} />
      </div>
    </div>
  );
}

function Figure({ art, k, v, good = false }: { art: StickerName; k: string; v: string; good?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <Sticker name={art} size={46} />
      <dt className="order-2 text-[13px] leading-tight text-lilas">{k}</dt>
      <dd className={`whitespace-nowrap font-sans text-[min(22px,5.6vw)] font-black italic leading-none ${good ? 'text-neon' : 'text-soleil'}`}>{v}</dd>
    </div>
  );
}

/** Un fait marquant de la semaine, raconté en une ligne. */
function Moment({ art, title, children }: { art: StickerName; title: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Sticker name={art} size={54} />
      <div className="min-w-0">
        <div className="font-display text-[17px] leading-tight">{title}</div>
        <p className="text-pretty text-[14px] leading-snug text-lilas">{children}</p>
      </div>
    </li>
  );
}
