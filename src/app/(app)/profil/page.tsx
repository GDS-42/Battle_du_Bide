import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { requireFighter } from '@/lib/auth';
import type { StickerName } from '@/lib/art';
import { db } from '@/lib/db';
import { pushSubscriptions } from '@/lib/db/schema';
import { displayName, fighterFor } from '@/lib/battles';
import type { BadgeState } from '@/lib/engine/badges';
import { bmi, bmiView, stageLabel } from '@/lib/engine/silhouette';
import { lastBoost } from '@/lib/boost-log';
import { careerFor, rewardsFor } from '@/lib/career';
import { vapidPublicKey } from '@/lib/push';
import { fighterStyle } from '@/lib/look';
import { now, prettyDate } from '@/lib/time';
import { logout } from '@/app/actions/auth';
import { deleteAccount } from '@/app/actions/profile';
import { Fighter } from '@/components/Fighter';
import { Portrait } from '@/components/Portrait';
import { BoostBox } from '@/components/BoostBox';
import { WeightChart } from '@/components/WeightChart';
import { lostAs, pace, stepAround, weekly, type Pace, type Week } from '@/lib/weight-story';
import { shortDate } from '@/lib/weight-chart';
import { BmiTarget, chartTarget, ProgressBar } from '@/components/BmiTarget';
import { InstallCard } from '@/components/InstallPrompt';
import { Icon, RingScene, Ribbon, SectionTitle, Sticker } from '@/components/ui';
import { SettingsForm } from './SettingsForm';

export const metadata: Metadata = { title: 'Profil' };

const BADGE_GROUPS = [['regularite', 'Régularité'], ['progression', 'Progression'], ['sport', 'Sport'], ['combat', 'Combat']] as const;
const fmt = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtShort = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Entre guillemets, sans jamais laisser un « ! » ou un « » » seul à la ligne. */
const quote = (t: string) => `«\u00a0${t.replace(/ (?=[!?;:])/g, '\u00a0')}\u00a0»`;

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const user = await requireFighter('/profil');
  const style = await fighterStyle();
  const at = now();
  // Palmarès, badges et courbe : calculés à partir des pesées et des battles, jamais stockés.
  const { career: c, badges, personal: g, starts } = await careerFor(user, at);
  const reward = (await rewardsFor([user.id], at)).get(user.id);
  const lost = g.firstWeight !== null && g.trend !== null ? g.firstWeight - g.trend : null;
  // IMC en clair et prochain palier : comme la courbe, visibles par le joueur seul.
  const view = bmiView(g.trend ?? g.last, g.firstWeight, user.heightCm);
  const help = await lastBoost(user.id);
  const rhythm = pace(g.days), weeks = weekly(g.days), asObject = lost !== null ? lostAs(lost) : null;
  const subs = (await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id))).length;

  const cfg = fighterFor(user, g.trend ?? g.last, {}, reward, style);
  const name = displayName(user);
  const shape = stageLabel(bmi(g.trend ?? g.last, user.heightCm)).replace(/^Entre/, 'Silhouette entre');
  // Le nom reste à gauche du combattant : plus il est long, plus il est petit.
  const nameSize = Math.max(24, Math.min(58, Math.round(300 / name.length)));
  const next = nextBadge(badges);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col overflow-x-clip">
      <RingScene place="vestiaire" height={410} voile>
        <div className="absolute -right-5 bottom-[34px]" aria-hidden>
          <div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={{ ...cfg, w: 256, flip: true }} /></div>
        </div>
        <div className="absolute left-4 top-[max(20px,env(safe-area-inset-top))] flex max-w-[200px] flex-col items-start gap-2">
          <h1 className="extrude max-w-full break-words" style={{ fontSize: nameSize }}>{name.toUpperCase()}</h1>
          {user.nickname ? <span className="stroke-text font-display text-[21px] leading-tight">{quote(user.nickname)}</span> : null}
          <span className="stroke-text max-w-[140px] text-[14.5px] font-bold leading-tight">{shape}</span>
        </div>
      </RingScene>

      <div className="flex flex-col gap-8 px-4 pb-6">
        {/* Palmarès : la série en vedette, les trophées, puis le reste en une ligne */}
        <section aria-labelledby="palmares" className="affiche -mt-9 flex flex-col gap-3 px-4 pb-3.5 pt-3">
          <h2 id="palmares" className="sr-only">Mon palmarès</h2>
          <div className="flex items-center gap-1">
            <Sticker name="flamme" size={104} off={!c.currentStreak} className="-ml-4 -mr-2 -mt-9 max-[359px]:-ml-3 max-[359px]:w-[80px]" />
            <div className="min-w-0 flex-1">
              <div className="font-display text-[18px] leading-tight">Série en cours</div>
              <div className="text-[13.5px] leading-snug">{!c.currentStreak ? `${c.bestStreak ? `Ton record : ×${c.bestStreak}. ` : ''}Une pesée, et ça part.` : c.currentStreak >= c.bestStreak && c.bestStreak > 1 ? 'Ton record, et il grimpe encore.' : `Ton record : ×${c.bestStreak}.`}</div>
            </div>
            <div className={`shrink-0 font-sans font-black italic leading-none tracking-tight ${c.currentStreak > 99 ? 'text-[min(44px,11vw)]' : 'text-[min(58px,14vw)]'}`}>×{c.currentStreak}</div>
          </div>
          <div className="grid grid-cols-3 border-y-[3px] border-dotted border-encre/35 py-3">
            <Trophy art="ceinture" n={c.belts} label={c.belts > 1 ? 'Ceintures' : 'Ceinture'} />
            <Trophy art="lauriers" n={c.roundsWon} label={c.roundsWon > 1 ? 'Rounds gagnés' : 'Round gagné'} />
            <Trophy art="etoiles" n={c.kos} label="K.O." />
          </div>
          <p className="text-center text-[13.5px] font-semibold">
            {plural(c.weighIns, 'pesée')} · {plural(c.battles, 'battle')}{c.finished ? `, dont ${c.finished} finie${c.finished > 1 ? 's' : ''}` : ''}
          </p>
          {reward?.belt || reward?.gold ? (
            <p className="-mx-4 -mb-3.5 rounded-b-[14px] bg-soleil px-4 py-2.5 text-center text-[13.5px] leading-snug">
              {reward.belt ? <>Tu portes la <b>ceinture de champion</b>. </> : null}
              {reward.gold ? <>Tes <b>gants sont dorés</b> : ils le restent tant que ta série tient.</> : null}
            </p>
          ) : null}
        </section>

        {/* Badges : le prochain en vedette, puis l'album d'autocollants */}
        <section id="badges" className="flex scroll-mt-4 flex-col gap-4">
          <SectionTitle right={<><b className="text-soleil">{badges.filter((x) => x.earned).length}</b> sur {badges.length}</>}>Mes badges</SectionTitle>
          {next ? (
            <div className="card flex items-center gap-3 py-3 pl-2 pr-4">
              <Sticker name={next.def.art} size={96} className="-rotate-6" />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-soleil">{next.value > 0 ? 'Le prochain, à portée de gant' : 'Le prochain'}</div>
                <div className="font-display text-[23px] leading-tight">{next.def.name}</div>
                <p className="mb-2 text-[13.5px] leading-snug text-lilas">{next.def.how}</p>
                {counts(next) ? <Progress badge={next} /> : null}
              </div>
            </div>
          ) : <p className="card-line px-4 py-3 text-center text-[15px]">Album complet : tu as tous les badges. Respect.</p>}
          {BADGE_GROUPS.map(([group, title]) => (
            <div key={group}>
              <h3 className="label">{title}</h3>
              <ul className="mt-2 grid grid-cols-4 gap-x-1.5 gap-y-4">
                {badges.filter((x) => x.def.group === group).map((b, i) => <Badge key={b.def.key} badge={b} tilt={TILTS[i % TILTS.length]} />)}
              </ul>
            </div>
          ))}
        </section>

        <section id="courbe" className="flex scroll-mt-4 flex-col gap-2.5">
          <SectionTitle right={<span className="flex items-center gap-1.5"><Icon name="lock" size={15} />visible par toi seul</span>}>Ma courbe</SectionTitle>
          {g.count ? (
            <div className="card flex flex-col gap-3 p-4">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className={`font-sans text-[36px] max-[359px]:text-[29px] font-black italic leading-none whitespace-nowrap ${lost !== null && lost >= 0.05 ? 'text-soleil' : 'text-creme'}`}>
                    {lost === null ? '—' : Math.abs(lost) < 0.05 ? 'stable' : <>{lost > 0 ? '−' : '+'}{fmt(Math.abs(lost))}<span className="text-[20px]"> kg</span></>}
                  </div>
                  <div className="mt-1 text-[13px] text-lilas">depuis le {prettyDate(g.first!, false)}</div>
                </div>
                <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-2.5 whitespace-nowrap text-[14px] leading-snug max-[359px]:gap-x-1.5 max-[359px]:text-[13px]">
                  <dt className="text-lilas">Départ</dt><dd className="text-right font-bold">{fmt(g.firstWeight!)} kg</dd>
                  <dt className="text-lilas">Tendance</dt><dd className="text-right font-bold text-soleil">{g.trend !== null ? `${fmt(g.trend)} kg` : '—'}</dd>
                </dl>
              </div>
              {asObject && !view?.low ? <p className="-mt-1 text-[14.5px] leading-snug">Soit le poids <b>{asObject}</b>.</p> : null}
              <WeightChart days={g.days} periods marks={starts} target={chartTarget(view)} record={!view || !!view.step} label="Courbe de toutes tes pesées" />
              {rhythm && !view?.low ? <Rythme p={rhythm} around={view?.step ? stepAround(rhythm, view.step.left, g.days[g.days.length - 1].date) : null} step={view?.step?.bmi ?? null} /> : null}
              <div className="border-t-2 border-prune pt-3">
                {view ? <BmiTarget view={view} start={g.firstWeight} /> : (
                  <p className="text-[14px] leading-snug text-lilas">
                    <Link href="/combattant?next=/profil" className="font-bold text-soleil underline">Indique ta taille</Link> pour voir ton IMC et ton prochain palier.
                  </p>
                )}
              </div>
              {weeks.length > 1 ? <Semaines weeks={weeks} /> : null}
            </div>
          ) : (
            <p className="card-line px-4 py-4 text-[14px] text-lilas">Ta courbe démarre à ta première pesée. <Link href="/pesee" className="font-bold text-soleil underline">Je me pèse</Link></p>
          )}
        </section>

        {/* Sa voix : ce qu'il lance en montant sur le ring, et le nom de son super */}
        <section className="flex flex-col gap-4">
          <SectionTitle>Sur le ring</SectionTitle>
          <div className="flex items-end gap-4">
            <Portrait cfg={cfg} size={92} expr="rage" />
            <div className="bulle min-w-0 flex-1 py-3">
              <span className="block break-words text-[19px] font-extrabold italic leading-tight">{user.entrance ? quote(user.entrance) : 'Il me faut une phrase d’entrée…'}</span>
              <span className="mt-0.5 block text-[12.5px] opacity-75">en montant sur le ring</span>
            </div>
          </div>
          {user.superMove ? (
            <div className="relative -mx-4 -rotate-1 border-y-[3px] border-encre bg-magenta py-2.5 pl-[92px] pr-4 shadow-[inset_0_3px_0_rgba(255,255,255,.28),0_5px_0_#140A22]">
              <Sticker name="eclair" size={78} className="absolute -top-3 left-3" />
              <div className="text-[12.5px] font-bold text-creme">Ton super</div>
              <div className="stroke-text break-words font-sans text-[22px] font-black italic uppercase leading-tight text-soleil">{user.superMove}</div>
            </div>
          ) : null}
          <Link href="/combattant?next=/profil" className="btn btn-soleil mt-1 w-full px-3 text-[min(19px,5vw)]">RETOUCHER MON COMBATTANT</Link>
        </section>

        <section id="coup-de-pouce" className="flex scroll-mt-4 flex-col gap-3">
          <SectionTitle right={help?.pct ? <b className="text-soleil">+{help.pct} %</b> : null}>Coup de pouce</SectionTitle>
          <BoostBox saved={help ? { age: help.age, day: help.day } : null} />
        </section>

        {/* L'intendance, regroupée et calme */}
        <section className="flex flex-col gap-3">
          <SectionTitle>Réglages</SectionTitle>
          <SettingsForm weighTime={user.weighTime} notifyOn={user.notifyOn} timezone={user.timezone} vapidKey={vapidPublicKey()} pushDevices={subs} />
          <div className="card-line mt-1 flex flex-col divide-y-2 divide-prune/60 px-4">
            <Link href="/aide" className="flex min-h-[54px] items-center gap-3 text-[15.5px] font-bold"><Icon name="help" size={20} className="text-soleil" /><span className="flex-1">Comment ça marche ?</span><Icon name="back" size={16} className="rotate-180 text-lilas" /></Link>
            <InstallCard />
            <details className="group">
              <summary className="flex min-h-[54px] cursor-pointer list-none items-center gap-3 text-[15.5px] font-bold [&::-webkit-details-marker]:hidden"><Icon name="user" size={20} className="text-soleil" /><span className="flex-1">Mes données</span><Chevron /></summary>
              <p className="pb-3 text-[14px] leading-snug text-lilas">Tes pesées t'appartiennent : télécharge-les quand tu veux.</p>
              <div className="grid grid-cols-2 gap-2 pb-4">
                <a className="btn btn-violet min-h-12 px-2 text-base" href="/api/export?format=csv" download>Pesées (CSV)</a>
                <a className="btn btn-violet min-h-12 px-2 text-base" href="/api/export" download>Tout (JSON)</a>
              </div>
            </details>
            <form action={logout}>
              <button className="flex min-h-[54px] w-full cursor-pointer items-center gap-3 text-left text-[15.5px] font-bold"><Icon name="logout" size={20} className="text-soleil" /> Me déconnecter</button>
            </form>
            {/* Une confirmation ratée ramène ici : le volet se rouvre, sur le champ à corriger. */}
            <details className="group" open={erreur === 'confirmation'}>
              <summary className="flex min-h-[54px] cursor-pointer list-none items-center gap-3 text-[14px] font-bold text-lilas [&::-webkit-details-marker]:hidden"><span className="flex-1">Supprimer mon compte</span><Chevron /></summary>
              <form action={deleteAccount} className="flex flex-col gap-2 pb-4">
                <p className="text-[14px] leading-snug text-lilas">Tes pesées, photos et ton combattant seront effacés. Les battles que tu as créées passent à un autre membre.</p>
                <label className="flex flex-col gap-1"><span className="label">Tape SUPPRIMER pour confirmer</span>
                  <input className="field" name="confirm" autoComplete="off" autoFocus={erreur === 'confirmation'} /></label>
                {erreur === 'confirmation' ? <p role="alert" className="text-sm text-[#FF8FA3]">Confirmation incorrecte.</p> : null}
                <button className="btn min-h-12 bg-rouge text-base text-creme">Supprimer définitivement</button>
              </form>
            </details>
          </div>
        </section>
      </div>
    </main>
  );
}

/** Un trophée du palmarès : la vignette, et le compte posé dessus comme un tampon. */
function Trophy({ art, n, label }: { art: StickerName; n: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span className="relative" aria-hidden>
        <Sticker name={art} size={72} off={!n} />
        <span className="absolute -bottom-1.5 -right-3 font-sans text-[36px] font-black italic leading-none [-webkit-text-stroke:6px_#FFF4E3] [paint-order:stroke_fill]">{n}</span>
      </span>
      <span className="text-[13px] font-bold leading-tight"><span className="sr-only">{n} </span>{label}</span>
    </div>
  );
}

// ---- Badges ----
/** Les autocollants sont collés à la main : chacun penche un peu. */
const TILTS = [-5, 4, -2, 6, 3, -4];

/** Le badge à mettre en avant : le plus avancé de ceux qui restent ; à défaut d'avance, le premier de l'album. */
function nextBadge(badges: BadgeState[]): BadgeState | undefined {
  const ratio = (b: BadgeState) => b.value / b.def.goal;
  return badges.filter((b) => !b.earned).reduce<BadgeState | undefined>((best, b) => (best && ratio(best) >= ratio(b) ? best : b), undefined);
}

const unitOf = (def: BadgeState['def']) => (def.unit ? ` ${def.unit}` : '');
const doneOf = ({ def, value }: BadgeState) => fmtShort(Math.min(value, def.goal));

/** Y a-t-il un avancement à montrer ? Pas pour « une fois et c'est gagné », sauf un kilo déjà entamé. */
const counts = ({ def, earned, value }: BadgeState) => !earned && (def.goal > 1 || value > 0);

/** Avancement d'un badge : la barre, le compte et ce qu'il reste. */
function Progress({ badge }: { badge: BadgeState }) {
  const { def, value } = badge, left = def.goal - value;
  return (
    <>
      <ProgressBar ratio={value / def.goal} />
      <div className="mt-1 flex flex-wrap justify-between gap-x-2 whitespace-nowrap text-[13px]">
        <span className="text-lilas">{doneOf(badge)} / {def.goal}{unitOf(def)}</span>
        <b className="text-soleil">encore {fmtShort(left)}{left > 1 ? unitOf(def) : unitOf(def).replace(/s$/, '')}</b>
      </div>
    </>
  );
}

/**
 * Un autocollant de l'album. Le toucher ouvre sa fiche (popover du navigateur, sans script) : comment l'obtenir,
 * et où on en est. Le lecteur d'écran a déjà ce texte en description ; un navigateur sans popover l'affiche sous le nom.
 */
function Badge({ badge, tilt }: { badge: BadgeState; tilt: number }) {
  const { def, earned, value } = badge, id = `badge-${def.key}`, counted = counts(badge);
  return (
    <li className="min-w-0">
      <button type="button" popoverTarget={id} aria-describedby={`${id}-how`} className="flex w-full cursor-pointer flex-col items-center gap-1 text-center active:translate-y-0.5">
        <span style={{ rotate: `${tilt}deg` }}><Sticker name={def.art} size={68} off={!earned} /></span>
        <span className={`font-display text-[13.5px] leading-[1.1] ${earned ? '' : 'text-lilas'}`}>{def.name.replace(' %', '\u00a0%')}</span>
        {counted ? <span className="mt-0.5 block w-[54px]"><ProgressBar ratio={value / def.goal} className="h-[9px]" /></span> : null}
        <span className="sr-only">{earned ? ', obtenu' : counted ? `, à débloquer : ${doneOf(badge)} sur ${def.goal}${unitOf(def)}` : ', à débloquer'}</span>
      </button>
      <p id={`${id}-how`} className="hidden pt-1 text-center text-[12px] leading-tight text-lilas not-supports-[selector(:popover-open)]:block">{def.how}</p>
      <div id={id} popover="auto" role="dialog" aria-labelledby={`${id}-name`} className="feuille feuille-corps animate-rise not-supports-[selector(:popover-open)]:hidden">
        <div className="relative flex flex-col items-center gap-2 pb-2 text-center">
          <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Fermer" className="pill absolute right-0 top-0 size-11 px-0 text-[18px]">×</button>
          <Sticker name={def.art} size={150} off={!earned} />
          {earned ? <Ribbon className="-mt-5">OBTENU</Ribbon> : null}
          <h4 id={`${id}-name`} className="font-display text-[28px] leading-tight">{def.name}</h4>
          <p className="max-w-[320px] text-[16px] leading-snug">{def.how}</p>
          {counted ? <div className="mt-2 w-full max-w-[320px]"><Progress badge={badge} /></div> : null}
        </div>
      </div>
    </li>
  );
}

function Chevron() {
  return <Icon name="back" size={16} className="-rotate-90 text-lilas transition-transform group-open:rotate-90" />;
}

/** Le rythme récent, en une phrase : on le constate, on n'en fait jamais un reproche ni une promesse. */
function Rythme({ p, around, step }: { p: Pace; around: string | null; step: number | null }) {
  const n = <b className="whitespace-nowrap">{p.perWeek < 0 ? '−' : '+'}{fmt(Math.max(0.1, Math.abs(p.perWeek)))}&nbsp;kg par semaine</b>;
  const when = `ces ${p.weeks} dernières semaines`;
  return (
    <div className="flex items-center gap-3">
      <Sticker name="metronome" size={52} />
      <p className="min-w-0 flex-1 text-[14.5px] leading-snug">
        {p.kind === 'stable' ? <>Ta tendance <b>tient bon</b> {when}. Tenir, c'est déjà un combat.</>
          : p.kind === 'hausse' ? <>{n} {when}. Ça monte, ça descend : une série de pesées, et la courbe repart.</>
          : p.kind === 'rapide' ? <>{n} {when} : c'est rapide. Entre 0,5 et 1&nbsp;kg par semaine, ça tient mieux dans la durée.</>
          : <>Ton rythme : {n} {when}.{around ? <> Si tu le gardes, le palier IMC&nbsp;{step} tombe vers <b className="whitespace-nowrap">{around}</b>.</> : null}</>}
      </p>
    </div>
  );
}

/** Les chiffres de la courbe, semaine par semaine, pour qui préfère un tableau. */
function Semaines({ weeks }: { weeks: Week[] }) {
  return (
    <details className="group border-t-2 border-prune">
      <summary className="-mb-2 flex min-h-[50px] cursor-pointer list-none items-center gap-3 text-[15px] font-bold [&::-webkit-details-marker]:hidden"><span className="flex-1">Semaine par semaine</span><Chevron /></summary>
      <div className="mt-1 max-h-[330px] overflow-y-auto">
        <table className="w-full text-[14px]">
          <thead className="sticky top-0 bg-violet text-left text-[12.5px] text-lilas">
            <tr><th className="py-1.5 font-bold">Semaine du</th><th className="text-right font-bold">Tendance</th><th className="text-right font-bold">Écart</th><th className="text-right font-bold">Pesées</th><th className="text-right font-bold">Sport</th></tr>
          </thead>
          <tbody className="divide-y divide-prune/60">
            {weeks.map((w) => (
              <tr key={w.monday}>
                <th scope="row" className="py-2 text-left font-bold">{shortDate(w.monday)}</th>
                <td className="text-right">{fmt(w.trend)}</td>
                <td className={`text-right font-bold ${w.delta !== null && w.delta <= -0.05 ? 'text-soleil' : ''}`}>{w.delta === null ? '—' : Math.abs(w.delta) < 0.05 ? '=' : `${w.delta < 0 ? '−' : '+'}${fmt(Math.abs(w.delta))}`}</td>
                <td className="text-right">{w.weighIns}</td>
                <td className="text-right">{w.sports || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
