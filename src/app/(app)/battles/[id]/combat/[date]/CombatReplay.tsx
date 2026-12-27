'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toggleReaction } from '@/app/actions/battle';
import type { Stage, StageSide } from '@/components/bd/engine';
import { Fighter } from '@/components/Fighter';
import { Burst, HpBar, Icon, RingScene, SectionTitle, Sticker } from '@/components/ui';
import { assetsOf } from '@/lib/fighter/bd';
import type { FighterRender } from '@/lib/fighter/types';
import { actorsOf, toBeats, type Beat, type Scene, type SideView } from '@/lib/replay/model';
import { buzz, cheer, crowdBed, play, prepareSounds, primeAudio, setSoundOn, soundOn, type SoundName } from '@/lib/sound';
import { BdStage, type RestPose } from './BdStage';

export type { Scene, SideView };
interface Reaction { key: string; label: string; icon: string; count: number; mine: boolean }
/** Avancement d'un combat animé : qui a déjà agi, quels coups ont porté, quelle séquence est en cours. */
interface Anim { said: ('a' | 'b')[]; landed: { a: boolean; b: boolean }; beat: number; count: number; label: string }

// Étapes : 0 = prêt, 1 = A frappe, 2 = B réplique, 3 = bilan
const STEP_MS = [0, 1900, 1900, 0];
const r = (n: number) => Math.max(0, Math.round(n));

function hitOf(s: SideView): { text: string; sub?: string; sound: SoundName; color: string; big: boolean } {
  const a = s.attack;
  if (s.boss) return { text: 'BIDE!', sub: `${r(a.total)} PV`, sound: 'jab', color: '#B98BFF', big: false };
  const sport = a.sport > 0 ? ' · dont sport' : '';
  if (!a.weighed && a.off) return { text: 'JAB', sub: `${r(a.total)} PV · ${sport ? 'jour off + sport' : 'jour off'}`, sound: 'jab', color: '#FFF4E3', big: false };
  if (!a.weighed && a.sport > 0) return { text: 'UPPERCUT', sub: `${r(a.total)} PV · sport`, sound: 'crochet', color: '#5CE1FF', big: false };
  if (!a.weighed) return { text: a.late ? 'TROP TARD' : 'ABSENT', sub: a.late ? 'pesée après la cloche' : 'pas de pesée', sound: 'bloque', color: '#CDB8F0', big: false };
  if (a.super > 0) return { text: 'SUPER!', sub: `${r(a.total)} PV${sport}`, sound: 'superCoup', color: '#2BFFB0', big: true };
  if (a.crochet > 0) return { text: 'CROCHET', sub: `${r(a.total)} PV${sport}`, sound: 'crochet', color: '#FFD23D', big: true };
  return { text: 'JAB', sub: `${r(a.total)} PV${sport || (a.blocked ? ' · crochet bloqué' : '')}`, sound: 'jab', color: '#FFF4E3', big: false };
}
/** Bandeau du ring quand un camp agit. */
function labelOf(s: SideView): string {
  if (s.boss) return 'LE BIDE FRAPPE';
  if (!s.attack.weighed && s.attack.off) return `JAB AUTO DE ${s.name.toUpperCase()} · JOUR OFF`;
  if (!s.attack.weighed && s.attack.sport > 0) return `UPPERCUT DE ${s.name.toUpperCase()} · SPORT`;
  if (!s.attack.weighed) return `${s.name.toUpperCase()} ${s.attack.late ? 'EN RETARD' : 'A SÉCHÉ'}`;
  return `${hitOf(s).text.replace('!', '')} DE ${s.name.toUpperCase()}${s.attack.combo > 1 ? ` · COMBO ×${s.attack.combo}` : ''}`;
}
/** Les dessins d'un camp pour le combat animé ; null si l'un d'eux manque (le replay sobre prend alors le relais). */
function stageSide(v: SideView): StageSide | null {
  const lead = v.fighters[0]?.cfg.sprite;
  return lead ? { lead, partner: v.fighters[1]?.cfg.sprite ?? null } : null;
}
const endOf = (sc: Scene) => ({ koA: sc.ko === 'a' || sc.ko === 'both', koB: sc.ko === 'b' || sc.ko === 'both' });
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Replay du combat du soir. Deux mises en scène :
 * - le replay sobre (étapes 0 à 3, minuteries) : le seul jusqu'ici, inchangé ;
 * - le combat animé du look « BD » (`bd`), joué par un moteur chargé au clic. Au moindre défaut (dessin manquant,
 *   moteur qui ne se charge pas, mouvement réduit demandé), le replay sobre reprend la main.
 */
export function CombatReplay({ battleId, title, round, day, when, dateLabel, scenes, reactions, target, lastOfRound, recapHref, bd = false, flame = 0 }: {
  battleId: string; title: string; round: number; day: number; when: string; dateLabel: string;
  scenes: Scene[]; reactions: Reaction[]; target: string; lastOfRound: boolean; recapHref: string | null; bd?: boolean; flame?: number;
}) {
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(true);
  const [shake, setShake] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set()); // combats déjà regardés (ou passés) : leur score peut s'afficher
  // Combat animé : `sober` = replay sobre ; `live` = le moteur tient la scène ; `anim` = avancement de l'animation en cours.
  const [sober, setSober] = useState(() => !bd || !scenes.every((sc) => stageSide(sc.a) && stageSide(sc.b)));
  const [live, setLive] = useState(false);
  const [anim, setAnim] = useState<Anim | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const engineRoot = useRef<HTMLDivElement | null>(null);
  const stage = useRef<Stage | null>(null);
  const loaded = useRef<string | null>(null); // combat dont les dessins sont montés dans le moteur
  const token = useRef(0); // toute nouvelle action invalide l'animation en cours
  const introSeen = useRef(new Set<string>());
  const s = scenes[idx];

  useEffect(() => { setSound(soundOn()); }, []);
  useEffect(() => { if (step === 3) setSeen((v) => (v.has(s.key) ? v : new Set(v).add(s.key))); }, [step, s.key]);
  useEffect(() => { if (reducedMotion()) setSober(true); }, []);
  // Les dessins du premier combat se chargent pendant que le joueur lit l'écran : le combat démarre sans attendre.
  // De simples images, pas le moteur ; rien en mode sobre ni quand le téléphone économise les données.
  useEffect(() => {
    const first = scenes[0];
    if (sober || !first || first.idle || reducedMotion()) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const urls = new Set<string>();
    for (const side of [first.a, first.b]) {
      const v = stageSide(side);
      if (!v) return;
      for (const u of assetsOf(v.lead)) urls.add(u);
      if (v.partner) for (const u of assetsOf(v.partner, ['garde', 'touche', 'ko', 'victoire'])) urls.add(u);
    }
    const keep = [...urls].map((u) => { const im = new Image(); im.decoding = 'async'; im.src = u; return im; });
    return () => { for (const im of keep) im.src = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => () => { clear(); token.current++; stage.current?.destroy(); stage.current = null; }, []);

  const runStep = useCallback((n: number, sc: Scene) => {
    setStep(n);
    if (n === 1 || n === 2) {
      const h = hitOf(n === 1 ? sc.a : sc.b);
      play(h.sound);
      if (h.big) { setShake((x) => x + 1); buzz(h.text === 'SUPER!' ? [40, 60, 90] : 50); }
    }
    if (n === 3) {
      if (sc.ko) { play('ko'); buzz([80, 60, 160]); setShake((x) => x + 1); } else play('cloche');
      return;
    }
    timer.current = setTimeout(() => runStep(n + 1, sc), STEP_MS[n] || 1100);
  }, []);

  const startSober = (sc: Scene) => {
    play('combat');
    timer.current = setTimeout(() => runStep(1, sc), 1100);
  };

  /** Joue le combat animé. `my` : numéro de cette lecture ; si une autre action survient, elle s'efface sans rien toucher. */
  const animate = async (sc: Scene, my: number) => {
    const stale = () => my !== token.current;
    const beats = toBeats(sc, !introSeen.current.has(sc.key));
    setAnim({ said: [], landed: { a: false, b: false }, beat: 0, count: beats.length, label: 'ÇA SE PRÉPARE…' });
    try {
      const a = stageSide(sc.a), b = stageSide(sc.b);
      if (!a || !b) throw new Error('dessins indisponibles');
      if (!stage.current) {
        const { createStage } = await import('@/components/bd/engine');
        if (stale()) return;
        if (!engineRoot.current) throw new Error('scène absente');
        stage.current ??= createStage(engineRoot.current, { play, buzz, crowd: cheer, bed: crowdBed });
      }
      if (loaded.current !== sc.key) {
        loaded.current = null;
        await stage.current.load(a, b);
        if (stale()) return;
        loaded.current = sc.key;
      }
      // Les vrais sons finissent de se charger avant que l'animation démarre (jamais plus d'une seconde et demie d'attente).
      await Promise.race([prepareSounds(), new Promise((res) => setTimeout(res, 1500))]);
      if (stale()) return;
      setLive(true);
      introSeen.current.add(sc.key);
      const label = (beat: Beat) => (beat.kind === 'intro' ? `${sc.a.name} VS ${sc.b.name}`.toUpperCase() : beat.kind === 'doubleKo' ? 'DOUBLE K.O. !' : labelOf(sc[beat.by]));
      const end = await stage.current.play(beats, {
        onBeat: (n, beat) => { if (!stale()) setAnim((v) => v && { ...v, beat: n, label: label(beat), said: [...v.said, ...actorsOf(beat).filter((c) => !v.said.includes(c))] }); },
        onImpact: (by) => { if (!stale()) setAnim((v) => v && { ...v, landed: { ...v.landed, [by]: true } }); }
      });
      if (stale() || end !== 'done') return;
      // Un K.O. sans coup final animé (vainqueur absent) : on couche quand même le vaincu.
      if (sc.ko && !beats.some((x) => x.kind === 'ko' || x.kind === 'doubleKo')) stage.current.rest(endOf(sc));
      setStep(3);
      if (!sc.ko) { play('cloche'); cheer('applaud', 0.8); }
    } catch (err) {
      if (stale()) return;
      console.warn('Combat animé indisponible : replay sobre.', err);
      stage.current?.destroy(); stage.current = null; loaded.current = null;
      setLive(false); setSober(true); setAnim(null);
      startSober(sc);
    }
  };

  const start = (i = idx) => {
    clear(); token.current++;
    const sc = scenes[i];
    setIdx(i); setStarted(true); setStep(0); setAnim(null);
    // Le moteur montre encore un autre combat : on l'arrête et on rend la scène aux dessins au repos.
    if (stage.current && loaded.current !== sc.key) { stage.current.rest({ koA: false, koB: false }); setLive(false); }
    if (sc.idle) { setStep(3); return; }
    primeAudio(); // dans le geste du joueur : sans cela, les bruitages lancés plus tard par l'animation restent muets sur iPhone
    void prepareSounds(); // les vrais sons (coups, salle) se chargent pendant que le combat se prépare ; d'ici là, les sons fabriqués
    if (sober || reducedMotion()) { if (!sober) setSober(true); startSober(sc); return; }
    void animate(sc, token.current);
  };
  const skip = () => {
    clear(); token.current++;
    if (stage.current && loaded.current === s.key) stage.current.rest(endOf(s));
    setStarted(true); setStep(3); setAnim(null);
  };
  const toggleSound = () => {
    const v = !sound;
    setSound(v); setSoundOn(v); // couper le son éteint aussi le fond de foule
    if (!v) return;
    play('cloche', true);
    if (anim && step < 3) { void prepareSounds(); crowdBed(true); } // remis en plein combat animé : la salle revient
  };

  // Onglet masqué en plein combat animé : minuteries et animations se désynchronisent ; on passe au résultat.
  const onHide = useRef(() => {});
  useEffect(() => { onHide.current = () => { if (document.hidden && anim && step < 3) skip(); }; });
  useEffect(() => {
    const f = () => onHide.current();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);

  // Ce qui est déjà révélé : par étape dans le replay sobre, par séquence jouée dans le combat animé.
  const animated = !sober && step < 3 && anim !== null;
  const order: ('a' | 'b')[] = s.ko === 'b' ? ['b', 'a'] : ['a', 'b']; // ordre des coups du combat animé (le futur vaincu frappe d'abord)
  const hitB = animated ? anim.landed.a : step >= 1; // le coup de A a porté
  const hitA = animated ? anim.landed.b : step >= 2; // le coup de B a porté
  const said: ('a' | 'b')[] = animated ? anim.said : sober ? (step >= 2 ? ['a', 'b'] : step >= 1 ? ['a'] : []) : step >= 3 ? order : [];
  const hpA = hitA ? s.hpAfter.a : s.hpBefore.a;
  const hpB = hitB ? s.hpAfter.b : s.hpBefore.b;
  const lostA = hitA ? s.hpBefore.a - s.hpAfter.a : 0;
  const lostB = hitB ? s.hpBefore.b - s.hpAfter.b : 0;
  const poseA: FighterRender['pose'] = step === 1 ? 'punch' : step === 2 ? 'hurt' : step === 3 && (s.ko === 'a' || s.ko === 'both') ? 'hurt' : 'guard';
  const poseB: FighterRender['pose'] = step === 2 ? 'punch' : step === 1 ? 'hurt' : step === 3 && (s.ko === 'b' || s.ko === 'both') ? 'hurt' : 'guard';
  const hit = step === 1 ? hitOf(s.a) : step === 2 ? hitOf(s.b) : null;
  const shown = [
    ...(started && s.lines.intro ? [{ t: s.lines.intro, c: 'intro' }] : []), // reprise après un K.O. : annoncée dès le lancement
    ...said.flatMap((c) => s.lines[c].map((t) => ({ t, c: c as string }))),
    ...(step >= 3 && s.lines.end ? [{ t: s.lines.end, c: 'end' }] : [])
  ];
  const progress = !started ? 0 : animated ? Math.round(8 + (84 * (anim.beat + 0.5)) / Math.max(1, anim.count)) : step === 0 ? 8 : step === 1 ? 40 : step === 2 ? 72 : 100;
  const endBanner = s.ko ? 'K.O. !' : lastOfRound ? 'FIN DU ROUND' : 'FIN DU COMBAT';
  // Reprise après un K.O. de la veille : tout le monde repart barre pleine, le bandeau l'annonce.
  const opening = s.fresh ? 'NOUVELLE MANCHE' : `ROUND ${round} · JOUR ${day}`;
  const banner = step === 0 ? opening : hit ? labelOf(step === 1 ? s.a : s.b) : endBanner;
  // Combat animé : bandeau et poses de repos (le moteur anime le reste)
  const bdBanner = step >= 3 ? (s.ko === 'both' ? 'DOUBLE K.O. !' : endBanner) : animated ? anim.label : opening;
  // Score aux K.O. du round : celui d'avant le combat, puis celui d'après une fois le résultat connu.
  const kos = step >= 3 ? s.kos.after : s.kos.before;
  const restOf = (me: 'a' | 'b'): RestPose => (step < 3 || !s.ko ? 'garde' : s.ko === me || s.ko === 'both' ? 'ko' : 'victoire');
  // Avant le départ : les deux combattants restent visibles, le bouton est à leurs pieds.
  const startOverlay = !started ? (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-between bg-gradient-to-b from-encre/60 via-encre/0 via-40% to-encre/85 px-4 pb-4 pt-3 text-center">
      <div>
        <div className="stroke-text font-display text-[23px] leading-tight text-soleil">{s.idle ? (s.revived ? 'Pas de combat ce soir-là' : 'Ce duel est déjà plié') : s.fresh ? `Nouvelle manche : ${s.hpMax} PV partout` : dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</div>
        <div className="stroke-text text-[14px] font-bold">{s.idle || s.fresh ? dateLabel : `Round ${round} · jour ${day}`}</div>
      </div>
      <button type="button" onClick={() => start()} className="btn btn-soleil min-h-14 px-6 text-[23px]">
        <Icon name="play" size={22} /> {s.idle ? 'VOIR LE RÉSULTAT' : 'LANCER LE COMBAT'}
      </button>
    </div>
  ) : null;

  return (
    <div className="flex flex-col">
      <header className="flex flex-col gap-2 bg-encre px-3.5 pb-3 pt-[max(14px,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between text-[12px] font-bold tracking-[0.12em] text-lilas">
          <a href={`/battles/${battleId}`} className="flex min-h-11 items-center gap-1 text-creme" aria-label="Retour au ring"><Icon name="back" size={18} /> RING</a>
          <span className="flex min-w-0 flex-col items-center px-2 leading-tight"><span className="max-w-full truncate text-creme">{title.toUpperCase()}</span><span>{when}</span></span>
          <button type="button" onClick={toggleSound} className="grid size-11 place-items-center text-creme" aria-label={sound ? 'Couper le son' : 'Activer le son'} aria-pressed={sound}>
            <Icon name={sound ? 'sound' : 'mute'} size={20} />
          </button>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_58px_minmax(0,1fr)] items-center gap-2">
          <HpBar max={s.hpMax} hp={hpA} ghost={lostA} label={`${s.a.name} : ${r(hpA)} PV`} />
          <div className="grid size-[58px] place-content-center place-items-center rounded-full border-[3px] border-creme bg-rouge leading-none">
            <span className="font-display text-[10px]">ROUND</span>
            <span className="font-sans text-[24px] font-black italic text-soleil">{round}</span>
          </div>
          <HpBar max={s.hpMax} hp={hpB} ghost={lostB} reverse label={`${s.b.name} : ${r(hpB)} PV`} />
        </div>
        <div className="flex items-start justify-between gap-2">
          <Name side={s.a} hp={r(hpA)} />
          {s.kos.show && kos.a + kos.b > 0 ? ( // jamais « 0 – 0 » : avant le premier K.O. du round, il annoncerait le K.O. du soir
            <span className="shrink-0 pt-1 font-display text-[14px] leading-tight text-soleil" aria-label={`K.O. marqués dans le round : ${s.a.name} ${kos.a}, ${s.b.name} ${kos.b}`}>K.O. {kos.a} – {kos.b}</span>
          ) : null}
          <Name side={s.b} hp={r(hpB)} right />
        </div>
      </header>

      {sober ? (
      <div key={shake} className={shake ? 'animate-shake' : ''}>
        <RingScene height={320} flame={flame}>
          <div className={`absolute inset-x-0 top-3.5 z-20 flex justify-center ${started ? '' : 'invisible'}`}>
            <div key={banner} className="animate-pop -skew-x-12 border-[3px] border-encre bg-rouge px-3 py-0.5 shadow-[4px_4px_0_#140A22]">
              <div className="skew-x-12 font-display text-[17px]">{banner}</div>
            </div>
          </div>
          <div className="absolute inset-x-3 bottom-10 z-10 flex items-end justify-between">
            <Corner side={s.a} pose={poseA} />
            <Corner side={s.b} pose={poseB} />
          </div>
          {hit ? (
            <div key={`${step}-${idx}`} className={`absolute top-[90px] z-20 animate-pop ${step === 1 ? 'right-[18%]' : 'left-[18%]'}`}>
              <Burst text={hit.text} sub={hit.sub} color={hit.color} />
            </div>
          ) : null}
          {step === 1 && s.a.attack.total > 0 ? <Float key={`fa-${idx}`} side="right" n={s.a.attack.total} /> : null}
          {step === 2 && s.b.attack.total > 0 ? <Float key={`fb-${idx}`} side="left" n={s.b.attack.total} /> : null}
          {step === 3 && s.ko ? (
            <div className="absolute inset-0 z-20 grid place-items-center bg-encre/30">
              <div className="animate-pop extrude text-[72px]">K.O.</div>
            </div>
          ) : null}
          {startOverlay}
        </RingScene>
      </div>
      ) : (
        <BdStage engineRef={engineRoot} live={live} a={s.a} b={s.b} poseA={restOf('a')} poseB={restOf('b')} banner={started ? bdBanner : null} flame={flame}>
          {startOverlay}
        </BdStage>
      )}

      <div className="mx-3.5 mt-3 flex items-center gap-3">
        <button type="button" onClick={() => start()} className="grid size-11 shrink-0 place-items-center rounded-full border-[3px] border-encre bg-soleil text-encre shadow-[0_4px_0_#140A22]" aria-label="Rejouer le combat">
          <Icon name="play" size={20} />
        </button>
        <div className="relative h-2 grow rounded bg-[#3A1F5E]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Avancement du combat">
          <div className="h-full rounded bg-soleil transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
        <button type="button" onClick={skip} className="min-h-11 px-2 text-[13px] font-bold text-lilas underline" disabled={step === 3}>Passer</button>
      </div>

      <section className="mx-3.5 mt-4 flex items-end gap-2.5" aria-live="polite" aria-label="Au micro">
        <Sticker name="micro" size={58} className="mb-1 shrink-0" />
        <div className="bulle flex min-h-[84px] min-w-0 flex-1 flex-col justify-center gap-2 px-4 py-3">
          {s.idle ? (
            <p>
              {s.revived
                ? `Ce duel a été arrêté par un K.O. plus tôt dans le round : pas de combat ce soir-là. Il reprend ensuite, ${s.hpMax} PV partout.`
                : 'Ce duel s\'est terminé par K.O. plus tôt dans le round. Les deux camps récupèrent jusqu\'au prochain round.'}
            </p>
          ) : null}
          {!s.idle && !shown.length ? <p>Le commentateur s'éclaircit la voix…</p> : null}
          {shown.map((l, i) => (
            <p key={i} className={`animate-rise ${l.c === 'end' ? 'border-t-2 border-encre/20 pt-2 font-bold' : ''}`}>
              <Marked text={l.t} marks={[{ name: s.a.name, cls: 'text-[#B3132E]' }, { name: s.b.name, cls: 'text-[#0B5FA5]' }]} />
            </p>
          ))}
        </div>
      </section>

      {step === 3 && recapHref && s.mine ? (
        <a href={recapHref} className="btn btn-soleil mx-3.5 mt-4 text-[20px]"><Sticker name="coupe" size={32} /> VOIR LE BILAN DU ROUND</a>
      ) : null}

      {step === 3 ? (
        <section className="mx-3.5 mt-6 flex flex-col gap-2.5">
          <SectionTitle>Réagir au combat</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {reactions.map((x) => (
              <form key={x.key} action={toggleReaction}>
                <input type="hidden" name="battleId" value={battleId} />
                <input type="hidden" name="target" value={target} />
                <input type="hidden" name="emoji" value={x.key} />
                <button className="pill min-h-11 gap-1.5" aria-pressed={x.mine} aria-label={`${x.label} (${x.count})`}>
                  <Icon name={x.icon as Parameters<typeof Icon>[0]['name']} size={18} /> {x.count || ''}
                </button>
              </form>
            ))}
          </div>
        </section>
      ) : null}

      {scenes.length > 1 ? (
        <section className="mx-3.5 mt-6 flex flex-col gap-2.5">
          <SectionTitle>Les combats de la soirée</SectionTitle>
          {scenes.map((sc, i) => (
            <button key={sc.key} type="button" onClick={() => start(i)}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl border-[3px] px-3 py-2 text-left ${i === idx ? 'border-soleil bg-violet' : 'border-encre bg-violet/60'}`}>
              <span className="min-w-0 truncate font-bold">{sc.a.name} <span className="text-lilas">vs</span> {sc.b.name}{sc.mine ? <span className="ml-2 text-[12px] text-soleil">TON DUEL</span> : null}</span>
              <span className="shrink-0 font-display text-soleil">{sc.idle ? 'K.O. avant' : seen.has(sc.key) ? `${r(sc.hpAfter.a)} – ${r(sc.hpAfter.b)}` : 'À voir'}</span>
            </button>
          ))}
        </section>
      ) : null}
    </div>
  );
}

/** Nom, surnom et PV d'un camp : un nom trop long se coupe, jamais ses PV. */
function Name({ side, hp, right = false }: { side: SideView; hp: number; right?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 flex-col ${right ? 'items-end' : ''}`}>
      <span className={`flex max-w-full items-baseline gap-1.5 font-display text-[20px] leading-none ${right ? 'flex-row-reverse' : ''}`}>
        <span className="font-sans text-[24px] font-black italic text-soleil">{hp}</span>
        <span className="min-w-0 truncate leading-tight">{side.name}</span>
      </span>
      <span className="max-w-full truncate text-[12px] text-lilas">{side.sub}</span>
    </div>
  );
}

/** Met en couleur le nom de chaque camp dans une phrase du commentateur (rouge à gauche, bleu à droite). */
function Marked({ text, marks }: { text: string; marks: { name: string; cls: string }[] }) {
  const names = marks.map((m) => m.name).filter(Boolean);
  // Espaces insécables à la française : ni « ! » ni « PV » seuls en début de ligne.
  text = text.replace(/ (?=[!?:;%»])/g, '\u00a0').replace(/(\d) (?=PV)/g, '$1\u00a0').replace(/« /g, '«\u00a0');
  if (!names.length) return <>{text}</>;
  const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${names.map(esc).sort((x, y) => y.length - x.length).join('|')})`, 'g'));
  return <>{parts.map((part, i) => {
    const m = marks.find((x) => x.name === part);
    return m ? <b key={i} className={m.cls}>{part}</b> : <span key={i}>{part}</span>;
  })}</>;
}

function Corner({ side, pose }: { side: SideView; pose: FighterRender['pose'] }) {
  const [main, second] = side.fighters;
  const flip = !!main?.cfg.flip;
  return (
    <div className={`relative flex items-end ${flip ? 'flex-row-reverse' : ''}`}>
      {second ? <div className={`${flip ? '-ml-10' : '-mr-10'} opacity-90`}><Fighter cfg={{ ...second.cfg, pose }} /></div> : null}
      {main ? <div className="relative"><Fighter cfg={{ ...main.cfg, pose }} title={side.name} /></div> : null}
    </div>
  );
}

function Float({ side, n }: { side: 'left' | 'right'; n: number }) {
  return (
    <div className={`pointer-events-none absolute top-[60px] z-20 animate-floatup font-sans text-[30px] font-black italic text-soleil stroke-text ${side === 'right' ? 'right-[12%]' : 'left-[12%]'}`} aria-hidden>
      −{Math.round(n)}
    </div>
  );
}
