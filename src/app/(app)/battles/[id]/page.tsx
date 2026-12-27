import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { appUrl, requireFighter } from '@/lib/auth';
import {
  bossFighter, battleStatus, computeState, displayName, endDateOf, fighterFor, fightPending, loadBundle, previewFor, recentFeed,
  roundOf, sideMembers, sideName, superState, warmupLabel, shownWeight, afterBell, boostsNow
} from '@/lib/battles';
import { beltHeld, roundPairings } from '@/lib/engine/battle';
import { FLAME_DECOR, ringFlame } from '@/lib/engine/flame';
import { trendLabel } from '@/lib/engine/recap';
import { BOSS_ID, hpAt, RULES } from '@/lib/engine/rules';
import { formatEuros, settleStakes } from '@/lib/engine/stakes';
import { rewardsFor } from '@/lib/career';
import { distinctPair } from '@/lib/fighter/bd';
import type { FighterRender } from '@/lib/fighter/types';
import { fighterStyle } from '@/lib/look';
import { personalSeries } from '@/lib/progress';
import { offStatus } from '@/lib/serie';
import { sportToday } from '@/lib/sport-log';
import { canStartTonight, START_MAX_DAYS } from '@/lib/start-date';
import { TAUNTS } from '@/lib/taunts';
import { addDays, dayDiff, now, prettyDate, zonedInstant } from '@/lib/time';
import { armSuper, leaveBattle, nudge, rematch } from '@/app/actions/battle';
import { Countdown } from '@/components/Countdown';
import { FaceOff } from '@/components/FaceOff';
import { InviteBox } from '@/components/InviteBox';
import { Portrait } from '@/components/Portrait';
import { SportBox, Tick } from '@/components/SportBox';
import { StartDateBox } from '@/components/StartDateBox';
import { TauntBox } from '@/components/TauntBox';
import { WeightChart } from '@/components/WeightChart';
import { chartTarget } from '@/components/BmiTarget';
import { bmiView } from '@/lib/engine/silhouette';
import { Empty, Gauge, HpBar, Icon, RingScene, Ribbon, SectionTitle, Sticker, TopBar } from '@/components/ui';

export const metadata: Metadata = { title: 'Le ring' };
const fmt = (n: number, d = 1) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
/** Vignette des nouvelles du fil (les messages des joueurs, eux, sont des bulles). */
const FEED_ART = { sport: 'uppercut', super: 'eclair', transformation: 'etoiles', nudge: 'sifflet', join: 'gants', system: 'micro' } as const;
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

export default async function RingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ invite?: string; erreur?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireFighter(`/battles/${id}`);
  const style = await fighterStyle();
  const bundle = await loadBundle(id);
  if (!bundle) notFound();
  const b = bundle.battle;
  if (!bundle.members.some((m) => m.userId === user.id)) redirect(`/b/${b.code}`);

  const at = now();
  const { state, until, today, input } = computeState(bundle, at);
  // Flamme du ring : jours d'affilée où tous les joueurs se sont pesés. Elle embellit le décor par paliers.
  const flame = ringFlame(input, today);
  const status = battleStatus(b, at);
  const end = endDateOf(b);
  const pudique = b.privacy === 'pudique';
  const mySide = state.sides.find((s) => s.members.includes(user.id));
  const fightAtToday = fightPending(b, today, at);
  const inBattle = today >= b.startDate && today <= end;
  const roundIdx = Math.max(0, Math.min(b.rounds - 1, Math.floor(dayDiff(b.startDate, today) / 7)));
  const roundRes = state.rounds[roundIdx];
  const hpNow = hpAt(addDays(b.startDate, roundIdx * 7)); // barres pleines du round
  const pairsNow = roundRes?.pairings ?? roundPairings(state.sides.map((s) => s.id), roundIdx).map(([a, c]) => ({ a, b: c, hpMax: hpNow, hp: { a: hpNow, b: hpNow }, winner: null, ko: false, koDate: null, kos: { a: 0, b: 0 }, resuming: false, weighIns: { a: 0, b: 0 }, damage: { a: 0, b: 0 }, complete: false }));
  const myPair = pairsNow.find((p) => p.a === mySide?.id || p.b === mySide?.id);
  const lastFight = until ? state.days.find((d) => d.date === until) : undefined;
  const lastMyPair = lastFight?.pairings.find((p) => p.a === mySide?.id || p.b === mySide?.id);
  const weighedToday = (uid: string) => bundle.weighIns.some((w) => w.userId === uid && w.date === today);
  const me = state.players[user.id];
  const preview = inBattle ? previewFor(bundle, user.id, today) : null;
  const yesterday = inBattle ? previewFor(bundle, user.id, addDays(today, -1)) : null;
  const off = offStatus(preview, yesterday?.combo ?? 0);
  // Ma série et mes gardes telles qu'elles sont maintenant : tant que la journée n'est pas jouée, rien n'est perdu.
  const mine0 = (preview && !preview.attack.weighed && !preview.attack.late && !afterBell(b, today, at) ? yesterday : preview) ?? me;
  const sport = await sportToday(user, at, id);
  const { armed: superArmed, ready: superReady } = superState(bundle, user.id, at);
  // Récompenses portées par les combattants : gants dorés (série de 21 jours), ceinture de champion
  const rewards = await rewardsFor(bundle.members.map((m) => m.userId), at);
  const lookOf = (m: (typeof bundle.members)[number], extra: Partial<FighterRender> = {}) => fighterFor(m.user, shownWeight(bundle, state, m.userId, today), extra, rewards.get(m.userId), style);
  const teamOf = (sideId: string, pose?: string): FighterRender[] => {
    const extra = pose ? { spritePose: pose } : {};
    return sideId === BOSS_ID ? [bossFighter(extra, style)] : sideMembers(bundle, sideId).slice(0, 2).map((m) => lookOf(m, extra));
  };
  // Face-à-face : deux combattants dessinés à l'allure identique seraient indiscernables, le camp d'en face change de teinte.
  const faceOff = (mine: string, theirs: string, myPose?: string, theirPose?: string) => {
    const a = teamOf(mine, myPose), b = teamOf(theirs, theirPose);
    if (a[0]?.sprite && b[0]?.sprite) b[0] = { ...b[0], sprite: distinctPair(a[0].sprite, b[0].sprite) };
    return { a, b };
  };
  // Photo de balance (mode transparent) : la dernière déjà révélée
  const photoOf = (uid: string) => !pudique && b.photoProof
    ? bundle.weighIns.filter((w) => w.userId === uid && w.photoPath && (uid === user.id || w.date < today || !fightAtToday)).at(-1)?.id ?? null
    : null;
  const personal = await personalSeries(user.id, today);
  const myBmi = bmiView(personal.trend, personal.firstWeight, user.heightCm);
  // Le % perdu n'a de sens qu'une fois la battle commencée (poids de départ fixé)
  const done = weighedToday(user.id);
  const gauge = Math.min(RULES.SUPER_MAX, preview?.gauge ?? yesterday?.gauge ?? 0);
  // Mes soirées, de la plus récente à la plus ancienne : PV infligés et encaissés.
  const nights = state.days.flatMap((d) => {
    const p = d.pairings.find((x) => x.a === mySide?.id || x.b === mySide?.id);
    if (!p) return [];
    const [mineKey, theirKey] = p.a === mySide?.id ? (['a', 'b'] as const) : (['b', 'a'] as const);
    const dealt = Math.round(p.attacks[mineKey].total), taken = Math.round(p.attacks[theirKey].total);
    const tone = p.ko && p.ko !== 'both' ? (p.ko === theirKey ? 'win' : 'loss') : dealt > taken ? 'win' : dealt < taken ? 'loss' : 'nul';
    return [{ date: d.date, dealt, taken, ko: !!p.ko, tone }];
  }).reverse();
  const last = nights[0]?.date === until ? nights[0] : undefined;
  const lastScore = last ? (last.ko ? 'K.O. !' : `${last.dealt} PV infligés, ${last.taken} encaissés`) : null;
  const evenings = nights.filter((e) => e.date !== until).slice(0, 13);
  const helps = boostsNow(bundle).map((h) => ({ ...h, name: displayName(bundle.members.find((m) => m.userId === h.userId)!.user) }));
  const showLoss = !!me?.startWeight && today >= b.startDate;
  const feedRows = await recentFeed(id, 30);
  const { round: rNum, day: dNum } = roundOf(b, inBattle ? today : until ?? b.startDate);
  const inviteUrl = `${appUrl()}/b/${b.code}`;
  const showInvite = bundle.members.length < b.maxPlayers && status === 'warmup';

  // Fin de battle
  let finale: React.ReactNode = null;
  if (status === 'finished') {
    const champ = state.champion;
    const champMembers = champ ? state.sides.find((s) => s.id === champ)?.members ?? [] : [];
    const settle = b.potAmount ? settleStakes({
      mode: b.potMode ?? 'objectif', amount: b.potAmount, objectivePct: b.potObjective,
      players: Object.values(state.players).map((p) => ({ userId: p.userId, lossPct: p.lossPct })), championMembers: champMembers
    }) : null;
    const nameOf = (uid: string) => displayName(bundle.members.find((m) => m.userId === uid)!.user);
    const belt = champMembers.length === 1 ? beltHeld(champMembers[0], { battle: { format: b.format, startDate: b.startDate, rounds: b.rounds, members: bundle.members.map((m) => ({ userId: m.userId, team: m.team })) }, weighIns: bundle.weighIns.map((w) => ({ userId: w.userId, date: w.date, weight: w.weight })), supers: [] }, today) : null;
    finale = (
      <section className="flex flex-col gap-3">
        <div className="card flex flex-col items-center gap-2 p-5 text-center">
          <Ribbon>FIN DE LA BATTLE</Ribbon>
          <Sticker name={champ ? 'ceinture' : 'cloche'} size={120} className="mt-2" />
          <div className="font-display text-[28px] leading-tight text-soleil">{champ ? `${sideName(bundle, champ, true)} remporte la ceinture !` : 'Match nul : personne ne repart avec la ceinture.'}</div>
          {belt !== null ? <p className="text-sm text-lilas">{belt ? 'Ceinture défendue : tendance stable et pesées régulières.' : 'Ceinture vacante : la défense a lâché (tendance ou pesées).'}</p> : null}
        </div>
        {b.stakeText ? <div className="card-line px-4 py-3"><span className="label">Gage</span><p className="font-display text-[19px]">{b.stakeText}</p></div> : null}
        {settle ? (
          <div className="card-line flex flex-col gap-2 px-4 py-3">
            <span className="label">Cagnotte · {formatEuros(b.potAmount!)} chacun</span>
            {settle.carryOver ? <p>Personne n'a atteint l'objectif : la cagnotte est reportée sur la revanche.</p>
              : settle.transfers.length === 0 ? <p>Tout le monde a gagné : personne ne paie !</p>
              : settle.transfers.map((t, i) => <p key={i}><b>{nameOf(t.from)}</b> doit <b className="text-soleil">{formatEuros(t.amount)}</b> à <b>{nameOf(t.to)}</b></p>)}
          </div>
        ) : null}
        <form action={rematch}><input type="hidden" name="battleId" value={id} />
          <button className="btn btn-soleil w-full text-[24px]">REVANCHE ?</button></form>
      </section>
    );
  }

  return (
    <>
      <TopBar back="/battles" kicker={status === 'warmup' ? warmupLabel(b, at) : status === 'finished' ? 'Battle terminée' : `Round ${rNum}/${b.rounds} · jour ${dNum}`} title={b.name} />
      <main className="flex flex-col gap-5 pb-6">
        {/* Face-à-face du round */}
        {mySide && myPair ? (() => {
          const meIsA = myPair.a === mySide.id;
          const oppId = meIsA ? myPair.b : myPair.a;
          const myHp = meIsA ? myPair.hp.a : myPair.hp.b, oppHp = meIsA ? myPair.hp.b : myPair.hp.a;
          const lastDmgMe = lastMyPair && roundRes && lastFight?.roundIndex === roundIdx ? (meIsA ? lastMyPair.attacks.b.total : lastMyPair.attacks.a.total) : 0;
          const lastDmgOpp = lastMyPair && roundRes && lastFight?.roundIndex === roundIdx ? (meIsA ? lastMyPair.attacks.a.total : lastMyPair.attacks.b.total) : 0;
          // K.O. marqués dans le round. Après un K.O., le duel reprend au prochain combat, tout le monde barre pleine.
          const myKos = meIsA ? myPair.kos.a : myPair.kos.b, oppKos = meIsA ? myPair.kos.b : myPair.kos.a;
          const down = myHp <= 0 || oppHp <= 0; // un camp est au tapis : le dernier combat joué s'est fini par un K.O.
          const koBanner = myPair.resuming ? `K.O. ! · REPRISE ${fightAtToday ? 'CE SOIR' : 'DEMAIN SOIR'}`
            : myPair.ko && myPair.complete ? (down ? 'K.O. · ROUND TERMINÉ' : 'ROUND TERMINÉ') : null;
          // Le score aux K.O. s'affiche dès qu'il y en a, sauf quand les barres le disent déjà (un seul K.O., qui a clos le round).
          const showKos = myKos + oppKos > 0 && !(myPair.complete && myKos + oppKos === 1 && down);
          // Battle finie : le champion lève les bras. Sinon, on garde l'image du dernier combat (au tapis, bras levés ou en garde).
          const crowned = status === 'finished' && (state.champion === mySide.id || state.champion === oppId) ? state.champion : null;
          const poseOf = (side: string, hp: number, other: number) => (crowned ? (side === crowned ? 'victoire' : hp <= 0 ? 'ko' : 'touche') : hp <= 0 ? 'ko' : other <= 0 ? 'victoire' : undefined);
          return (
            <section aria-label="Face-à-face du round">
              <RingScene height={360} flame={flame.level} voile className="border-b-[5px] border-encre">
                <FaceOff {...faceOff(mySide.id, oppId, poseOf(mySide.id, myHp, oppHp), poseOf(oppId, oppHp, myHp))} />
                <div className="absolute inset-x-0 top-0 px-3 pt-3">
                  <div className="grid grid-cols-[1fr_54px_1fr] items-center gap-1.5">
                    <HpBar max={myPair.hpMax} hp={myHp} ghost={lastDmgMe} label={`${sideName(bundle, mySide.id)} : ${Math.round(Math.max(0, myHp))} PV`} />
                    <div className="z-10 -my-2 grid size-[54px] place-content-center place-items-center rounded-full border-[3px] border-encre bg-rouge leading-none shadow-[0_0_0_2px_#FFF4E3]">
                      <span className="font-display text-[10px]">ROUND</span><span className="font-sans text-[24px] font-black italic text-soleil">{rNum}</span>
                    </div>
                    <HpBar max={myPair.hpMax} hp={oppHp} ghost={lastDmgOpp} reverse label={`${sideName(bundle, oppId)} : ${Math.round(Math.max(0, oppHp))} PV`} />
                  </div>
                  <div className="stroke-text mt-2 flex items-baseline justify-between gap-2 font-display text-[20px] leading-none">
                    <span className="flex min-w-0 items-baseline gap-1.5"><span className="font-sans text-[25px] font-black italic text-soleil">{Math.round(Math.max(0, myHp))}</span><span className="truncate leading-tight">{sideName(bundle, mySide.id)}</span></span>
                    {showKos ? (
                      <span className="shrink-0 text-[16px] text-soleil" aria-label={`K.O. marqués dans le round : ${sideName(bundle, mySide.id)} ${myKos}, ${sideName(bundle, oppId)} ${oppKos}`}>K.O. {myKos} – {oppKos}</span>
                    ) : null}
                    <span className="flex min-w-0 flex-row-reverse items-baseline gap-1.5"><span className="font-sans text-[25px] font-black italic text-soleil">{Math.round(Math.max(0, oppHp))}</span><span className="truncate leading-tight">{sideName(bundle, oppId)}</span></span>
                  </div>
                </div>
                {koBanner ? <div className="absolute left-1/2 top-[92px] z-10 -translate-x-1/2 whitespace-nowrap"><Ribbon>{koBanner}</Ribbon></div> : null}
              </RingScene>
            </section>
          );
        })() : null}

        <div className="flex flex-col gap-6 px-4">
          {sp.erreur === 'createur' ? <p role="alert" className="text-sm text-[#FF8FA3]">Tu as ouvert ce ring : tu ne peux pas le quitter tant que d'autres joueurs y sont.</p> : null}
          {(sp.invite || status === 'warmup') && showInvite ? <InviteBox url={inviteUrl} name={b.name} note="Inscriptions ouvertes jusqu'au premier combat. Sans adversaire, le départ est reporté au soir suivant." /> : null}
          {status === 'warmup' && b.createdBy === user.id ? (
            <StartDateBox battleId={id} startDate={b.startDate} fightTime={b.fightTime} today={today} tomorrow={addDays(today, 1)}
              maxDate={addDays(today, START_MAX_DAYS)} tonightOk={canStartTonight(b.fightTime, b.timezone, at)} error={sp.erreur === 'date'} />
          ) : null}

          {/* Ce soir : les trois gestes du jour, et le coup qu'ils préparent */}
          {status !== 'finished' ? (
            <section className="card flex flex-col gap-3 p-3.5" aria-labelledby="ce-soir">
              <SectionTitle id="ce-soir" right={
                <span className="flex items-center gap-1.5 font-bold text-creme"><Icon name="clock" size={16} className="text-soleil" />
                  {inBattle
                    ? (fightAtToday ? <Countdown prefix="combat dans" target={zonedInstant(today, b.fightTime, b.timezone).getTime()} serverNow={at.getTime()} /> : 'combat joué')
                    : <Countdown prefix="dans" target={zonedInstant(b.startDate, b.fightTime, b.timezone).getTime()} serverNow={at.getTime()} />}
                </span>
              }>{!inBattle ? 'Premier combat' : fightAtToday ? 'Ce soir' : 'Aujourd’hui'}</SectionTitle>

              <div className="grid grid-cols-3 gap-2">
                <Link href={done ? '/pesee/coup' : '/pesee'} className="tuile" data-ton={done ? 'soleil' : undefined}>
                  <Sticker name="crochet" size={58} />
                  <strong>Pesée</strong>
                  <small className={done ? '' : 'text-soleil'}>{!done ? 'à faire' : preview?.attack.weighed ? `+${fmt(preview.attack.jab + preview.attack.crochet, 0)} PV` : 'faite'}</small>
                  {done ? <Tick /> : null}
                </Link>
                <SportBox tile done={sport.row?.kind ?? null} canCancel={sport.canCancel} counts={sport.counts} damage={RULES.SPORT_DAMAGE} />
                {superReady && !superArmed && inBattle ? (
                  <form action={armSuper} className="flex"><input type="hidden" name="battleId" value={id} />
                    <button className="tuile" style={{ boxShadow: 'inset 0 0 0 3px #E8287C' }}><Sticker name="eclair" size={58} /><strong>Super</strong><small className="text-soleil">prêt : l’armer</small></button></form>
                ) : (
                  <div className="tuile cursor-default" data-ton={superArmed ? 'magenta' : undefined}>
                    <Sticker name="eclair" size={58} off={!superArmed} />
                    <strong>Super</strong>
                    {superArmed ? <small>armé, +{RULES.SUPER_DAMAGE} PV</small> : <span className="mt-1"><Gauge slim value={gauge} max={RULES.SUPER_MAX} /></span>}
                    {superArmed ? <Tick /> : null}
                  </div>
                )}
              </div>

              {done ? (
                preview ? (
                  preview.attack.weighed ? (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[14px] leading-snug text-lilas"><b className="text-creme">Coup chargé.</b> Jab {preview.attack.jab}{preview.attack.crochet ? `, crochet ${fmt(preview.attack.crochet, 0)}` : ', crochet bloqué'}{preview.attack.sport ? `, sport ${fmt(preview.attack.sport, 0)}` : ''}{preview.attack.super ? `, super ${RULES.SUPER_DAMAGE}` : ''}.</p>
                      <span className="shrink-0 font-sans text-[30px] font-black italic leading-none text-soleil">{fmt(preview.attack.total, 0)} PV</span>
                    </div>
                  ) : <p className="text-[14px] leading-snug text-lilas">{preview.attack.off ? 'Pesée après l’heure du combat : ton jab est parti tout seul, et ta série continue.' : 'Pesée après l’heure du combat : pas de coup ce soir, mais ta série continue.'}</p>
                ) : <p className="text-[14px] leading-snug text-lilas">Pesée enregistrée : elle sert à fixer ton poids de départ.</p>
              ) : (
                <>
                  <Link href="/pesee" className="btn btn-soleil w-full text-[22px]">JE ME PÈSE</Link>
                  {off && fightAtToday ? (
                    <div className="flex items-center gap-3">
                      <Sticker name={off.tone === 'alerte' ? 'reveil' : 'hamac'} size={48} />
                      <p className={`text-[14px] leading-snug ${off.tone === 'alerte' ? 'text-orange' : 'text-lilas'}`}><b className="text-creme">{off.title}.</b> {off.text}</p>
                    </div>
                  ) : null}
                </>
              )}
              {helps.length ? (
                <p className="text-[13px] leading-snug text-lilas">
                  <Link href="/aide#coups" className="font-bold text-creme underline">Coup de pouce</Link> sur les crochets : {helps.map((h) => `${h.name} +${h.pct} %`).join(', ')}.
                </p>
              ) : null}
              {inBattle ? (
                <div className="flex items-center gap-4 border-t-2 border-prune pt-2.5 text-[14px]">
                  <span className="flex items-center gap-1.5"><Sticker name="flamme" size={24} />Combo <b className="text-soleil">×{mine0?.combo ?? 0}</b></span>
                  <span className="flex items-center gap-1.5"><Sticker name="bouclier" size={24} />Gardes <b className="text-soleil">{mine0?.garde ?? 0}</b></span>
                  <Link href="/aide#jours-off" className="-my-1 ml-auto grid size-11 shrink-0 place-items-center text-lilas" aria-label="Jours off, combo et gardes : comment ça marche ?"><Icon name="help" size={20} /></Link>
                </div>
              ) : null}
            </section>
          ) : finale}

          {/* Les combats : le dernier en grand, les autres avec leur score */}
          {status !== 'warmup' && until ? (
            <section className="flex flex-col gap-2.5">
              <SectionTitle>Les combats</SectionTitle>
              <Link href={`/battles/${id}/combat/${until}`} className="affiche flex items-center gap-3 py-2.5 pl-2.5 pr-4">
                <Sticker name="cloche" size={62} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[20px] leading-tight">{until === today ? 'Le combat de ce soir est prêt !' : 'Revoir le dernier combat'}</span>
                  <span className="block text-[13.5px] leading-snug">{until === today ? 'Installe-toi, la cloche a sonné.' : `${cap(prettyDate(until))}${lastScore ? ` · ${lastScore}` : ''}`}</span>
                </span>
                <span className="grid size-12 shrink-0 place-items-center rounded-full border-[3px] border-encre bg-magenta text-white shadow-[0_3px_0_#140A22]"><Icon name="play" /></span>
              </Link>
              {evenings.length ? (
                <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1.5" aria-label="Combats précédents">
                  {evenings.map((e) => (
                    <li key={e.date} className="shrink-0"><Link href={`/battles/${id}/combat/${e.date}`}
                      className={`flex min-w-[84px] shrink-0 flex-col items-center rounded-2xl border-[3px] border-encre px-2 py-1.5 text-center ${e.tone === 'win' ? 'bg-soleil text-encre' : e.tone === 'loss' ? 'bg-[#4A2A78]' : 'bg-violet-2'}`}>
                      <span className="text-[12px] font-bold opacity-80">{shortDay(e.date)}</span>
                      <span className="font-sans text-[19px] font-black italic leading-tight" aria-label={`${e.dealt} PV infligés, ${e.taken} encaissés`}>{e.ko ? 'K.O.' : `${e.dealt}–${e.taken}`}</span>
                    </Link></li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          {/* Les combattants aujourd'hui */}
          <section className="flex flex-col gap-2.5">
            <SectionTitle>{status === 'warmup' ? 'Sur le ring' : status === 'finished' ? 'Les combattants' : 'Le ring aujourd’hui'}</SectionTitle>
            <div className="card flex flex-col divide-y-2 divide-prune/60 px-3">
              {bundle.members.map((m) => {
                const p = state.players[m.userId], mine = m.userId === user.id;
                const ok = weighedToday(m.userId);
                return (
                  <div key={m.userId} className="flex items-center gap-3 py-2.5">
                    <Portrait cfg={lookOf(m)} size={54} expr={status === 'active' && !ok ? 'blase' : 'defi'} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-[18px] leading-tight">{displayName(m.user)}{m.user.nickname ? <span className="text-lilas"> « {m.user.nickname} »</span> : null}</div>
                      <div className="text-[13px] leading-snug text-lilas">
                        {p?.startWeight ? <>{trendLabel(p.lossPct)}{!pudique && p.trend ? ` · ${fmt(p.trend)} kg` : ''}{status === 'finished' ? ` · meilleur combo ×${p.bestCombo}` : ` · combo ×${mine ? mine0?.combo ?? p.combo : p.combo}`}</> : 'pas encore de pesée'}
                        {b.format === 'equipes' ? ` · ${b.teamNames?.[String(m.team ?? 1)] ?? `Équipe ${m.team}`}` : ''}
                      </div>
                    </div>
                    {photoOf(m.userId) ? <a href={`/api/photos/${photoOf(m.userId)}`} target="_blank" rel="noopener" className="grid size-11 shrink-0 place-items-center text-lilas" aria-label={`Photo de la balance de ${displayName(m.user)}`}><Icon name="camera" size={20} /></a> : null}
                    {status === 'finished' ? null : ok ? <span className="flex shrink-0 items-center gap-1 text-[14px] font-bold text-soleil"><Icon name="check" size={18} />pesé</span>
                      : !mine && inBattle && fightAtToday ? (
                        <form action={nudge}><input type="hidden" name="battleId" value={id} /><input type="hidden" name="to" value={m.userId} />
                          <button className="pill min-h-11" aria-label={`Coup de coude à ${displayName(m.user)}`}>Coup de coude</button></form>
                      ) : <span className="shrink-0 text-[14px] text-lilas">pas pesé</span>}
                  </div>
                );
              })}
              {today >= b.startDate ? (
                <div className="flex items-center gap-3 py-2.5">
                  <span className="grid w-[54px] shrink-0 place-items-center"><Sticker name="flamme" size={46} off={!flame.days || status === 'finished'} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 font-display text-[18px] leading-tight">
                      <span>Flamme du ring</span>
                      {status === 'finished' ? <span className="text-soleil">record : {plural(flame.best, 'jour')}</span>
                        : flame.days > 0 ? <span className="text-soleil">{plural(flame.days, 'jour')}</span>
                        : <span className="text-lilas">éteinte</span>}
                    </div>
                    <p className="text-[13px] leading-snug text-lilas">
                      {status === 'finished' ? 'La plus longue suite de jours où tout le ring s’est pesé.'
                        : flame.missing === 0 ? 'Tout le ring s’est pesé aujourd’hui.'
                        : flame.days > 0 ? `Encore ${plural(flame.missing, 'pesée')} aujourd’hui pour l’entretenir.`
                        : `Elle ${flame.best > 0 ? 'se rallume' : 's’allume'} quand tout le ring se pèse le même jour : encore ${plural(flame.missing, 'pesée')} aujourd’hui.`}
                      {status === 'finished' ? null
                        : flame.next ? ` Prochain décor à ${flame.next} jours : ${FLAME_DECOR[flame.level]}.`
                        : ' Le ring a tous ses décors.'}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
            {inBattle && fightAtToday ? <p className="flex items-center gap-2 px-1 text-[13px] text-lilas"><Icon name="lock" size={16} />Les résultats restent secrets jusqu'à {b.fightTime.replace(':', ' h ')}.</p> : null}
          </section>

          {/* Classement / rounds */}
          {state.rounds.length ? (
            <section className="flex flex-col gap-2.5">
              <SectionTitle>{b.format === 'duel' ? 'Les rounds' : 'Classement'}</SectionTitle>
              {b.format !== 'duel' ? (
                <div className="card overflow-hidden">
                  <table className="w-full text-left text-[14px]">
                    <thead className="bg-encre text-[12px] text-lilas"><tr><th className="px-3 py-2">#</th><th className="py-2">Camp</th><th className="py-2 text-center">V</th><th className="py-2 text-center">D</th><th className="py-2 text-center">N</th><th className="py-2 pr-3 text-right">PV infligés</th></tr></thead>
                    <tbody>
                      {state.standings.map((s, i) => (
                        <tr key={s.sideId} className={`border-t-2 border-prune/60 ${s.sideId === mySide?.id ? 'text-soleil' : ''}`}>
                          <td className="py-2 pl-2 pr-1 font-display">{i < 3 ? <Sticker name={(['or', 'argent', 'bronze'] as const)[i]} size={30} /> : <span aria-hidden className="grid w-[30px] place-items-center">{i + 1}</span>}<span className="sr-only">{i + 1}</span></td><td className="py-2 font-bold">{sideName(bundle, s.sideId)}</td>
                          <td className="py-2 text-center">{s.wins}</td><td className="py-2 text-center">{s.losses}</td><td className="py-2 text-center">{s.draws}</td><td className="py-2 pr-3 text-right">{Math.round(s.damageDealt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              <div className="grid grid-cols-4 gap-2">
                {state.rounds.map((r) => {
                  const p = r.pairings.find((x) => x.a === mySide?.id || x.b === mySide?.id) ?? r.pairings[0];
                  const won = p?.winner && p.winner === mySide?.id, lost = p?.winner && p.winner !== mySide?.id;
                  // K.O. du round, les miens d'abord (sans camp à moi : ceux du premier duel).
                  const kMe = p ? (p.b === mySide?.id ? p.kos.b : p.kos.a) : 0, kOpp = p ? (p.b === mySide?.id ? p.kos.a : p.kos.b) : 0;
                  return (
                    <Link key={r.index} href={`/battles/${id}/round/${r.index + 1}`} aria-label={`Bilan du round ${r.index + 1}`}
                      className={`rounded-2xl border-[3px] border-encre px-2 py-2 text-center ${p?.complete ? (won ? 'bg-soleil text-encre' : lost ? 'bg-[#4A2A78]' : 'bg-violet-2') : 'bg-magenta'}`}>
                      <div className="font-display text-[18px] leading-tight">R{r.index + 1}</div>
                      <div className="text-[12px] font-bold">{!p?.complete ? (kMe + kOpp > 0 ? `K.O. ${kMe} – ${kOpp}` : 'en cours') : won ? (kMe > kOpp ? 'K.O. !' : 'gagné') : lost ? 'perdu' : 'nul'}</div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Ma courbe, visible par moi seul */}
          {personal.count && status !== 'finished' ? (
            <section className="flex flex-col gap-2.5">
              <SectionTitle right={personal.trend !== null ? <>{showLoss ? <b className="text-soleil">{trendLabel(me.lossPct)}</b> : null}{showLoss ? ' · ' : ''}{fmt(personal.trend, 1)} kg</> : null}>Ta courbe</SectionTitle>
              <div className="card p-3.5">
                <WeightChart days={personal.days} marks={[{ date: b.startDate, label: 'Début' }]} target={chartTarget(myBmi)} record={!myBmi || !!myBmi.step} />
                {pudique ? <p className="mt-1 text-[12.5px] text-lilas">Visible par toi seul.</p> : null}
              </div>
            </section>
          ) : null}

          {/* Fil et chambrage */}
          <section className="flex flex-col gap-2">
            <SectionTitle>Le fil du ring</SectionTitle>
            {status !== 'finished' ? (
              <TauntBox battleId={id} suggestions={TAUNTS[b.tone]} />
            ) : null}
            {feedRows.length ? (
              <ol className="mt-1 flex flex-col gap-3">
                {feedRows.map(({ f, u }) => {
                  const said = f.kind === 'taunt' || f.kind === 'comment', mine = f.userId === user.id;
                  const when = f.createdAt.toLocaleString('fr-FR', { timeZone: b.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit' });
                  const author = said ? bundle.members.find((m) => m.userId === f.userId) : undefined;
                  if (!said) {
                    return (
                      <li key={f.id} className="flex items-center gap-2.5 text-[13.5px] leading-snug text-lilas">
                        <span className="grid w-[42px] shrink-0 place-items-center"><Sticker name={FEED_ART[f.kind as keyof typeof FEED_ART] ?? 'micro'} size={30} /></span>
                        <span className="min-w-0 flex-1">{f.text} <span className="whitespace-nowrap text-[12px] opacity-75">{when}</span></span>
                      </li>
                    );
                  }
                  return (
                    <li key={f.id} className={`flex items-end gap-3 ${mine ? 'flex-row-reverse' : ''}`}>
                      {author ? <Portrait cfg={lookOf(author)} size={42} expr="rire" flip={mine} /> : <span className="size-[42px] shrink-0 rounded-full border-[3px] border-encre bg-violet-2" />}
                      <div className={`bulle min-w-0 max-w-[78%] ${mine ? 'bulle-moi' : ''}`}>
                        <span className="block break-words">{f.text}</span>
                        <span className="block text-[12px] opacity-70">{mine ? 'toi' : u ? displayName(u) : '?'} · {when}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : <Empty>Rien encore. Écris le premier message !</Empty>}
          </section>

          {status === 'warmup' ? (
            <form action={leaveBattle} className="pt-2"><input type="hidden" name="battleId" value={id} />
              <button className="btn btn-ghost w-full text-base">{b.createdBy === user.id ? 'Supprimer ce ring' : 'Quitter ce ring'}</button></form>
          ) : null}
        </div>
      </main>
    </>
  );
}
