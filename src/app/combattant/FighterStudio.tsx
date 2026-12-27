'use client';
import { useMemo, useState, useTransition } from 'react';
import { Fighter } from '@/components/Fighter';
import { RingScene, SectionTitle } from '@/components/ui';
import { saveFighter } from '@/app/actions/fighter';
import { bmi, kFromBmi, stageLabel } from '@/lib/engine/silhouette';
import {
  ACC_OPTIONS, AGE_OPTIONS, BASE_OPTIONS, BEARD_OPTIONS, EYES_OPTIONS, HAIR_COLOR_OPTIONS, HAIR_STYLE_OPTIONS, LIPS_OPTIONS,
  MAIN_COLOR_OPTIONS, NOSE_OPTIONS, OUTFIT_OPTIONS, PRESETS, SKIN_OPTIONS
} from '@/lib/fighter/presets';
import type { FighterConfig } from '@/lib/fighter/types';
import { Field, StudioFooter, StudioHeader } from './parts';

type Tab = 'peau' | 'visage' | 'coiffure' | 'barbe' | 'acc' | 'tenue' | 'age' | 'corps';
const TABS: [Tab, string][] = [['peau', 'Peau'], ['visage', 'Visage'], ['coiffure', 'Coiffure'], ['barbe', 'Barbe'], ['acc', 'Access.'], ['tenue', 'Tenue'], ['age', 'Âge'], ['corps', 'Corps']];

export interface StudioInitial {
  presetKey: string | null;
  cfg: FighterConfig | null;
  name: string;
  nickname: string;
  superMove: string;
  entrance: string;
  heightCm: number | null;
  weighTime: string;
  weight: number | null;
  firstTime: boolean;
}

export function FighterStudio({ initial, next }: { initial: StudioInitial; next: string }) {
  const [step, setStep] = useState<1 | 2 | 3>(initial.cfg ? 2 : 1);
  const [presetKey, setPresetKey] = useState(initial.presetKey ?? PRESETS[0].key);
  const preset = PRESETS.find((p) => p.key === presetKey) ?? PRESETS[0];
  const [cfg, setCfg] = useState<FighterConfig>(initial.cfg ?? preset.cfg);
  const [tab, setTab] = useState<Tab>('coiffure');
  const [name, setName] = useState(initial.name);
  const [nickname, setNickname] = useState(initial.nickname);
  const [superMove, setSuperMove] = useState(initial.superMove || preset.move);
  const [entrance, setEntrance] = useState(initial.entrance);
  const [height, setHeight] = useState(initial.heightCm ? String(initial.heightCm) : '');
  const [weighTime, setWeighTime] = useState(initial.weighTime || '07:30');
  const [weight, setWeight] = useState(initial.weight ? String(initial.weight).replace('.', ',') : '');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const w = Number(weight.replace(',', '.')) || null;
  const h = Number(height) || null;
  const b = bmi(w, h);
  const k = b ? kFromBmi(b) : preset.k;
  const live = useMemo(() => ({ ...cfg, k, w: 188 }), [cfg, k]);

  const set = (patch: Partial<FighterConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const choosePreset = (key: string) => {
    const p = PRESETS.find((x) => x.key === key)!;
    setPresetKey(key);
    setCfg(p.cfg);
    if (!initial.superMove) setSuperMove(p.move);
  };
  const toggleAcc = (a: string) => setCfg((c) => {
    let cur = [...(c.acc ?? [])] as string[];
    if (cur.includes(a)) cur = cur.filter((x) => x !== a);
    else {
      const excl: Record<string, string> = { glassesRound: 'glassesSquare', glassesSquare: 'glassesRound', headband: 'bandana', bandana: 'headband' };
      cur = cur.filter((x) => x !== excl[a]);
      cur.push(a);
    }
    return { ...c, acc: cur as FighterConfig['acc'] };
  });

  // Chaque étape se lit depuis le haut.
  const go = (n: 1 | 2 | 3) => { setStep(n); window.scrollTo(0, 0); };

  const submit = () => {
    setError(null);
    start(async () => {
      const res = await saveFighter({
        presetKey, cfg, name, nickname, superMove, entrance, heightCm: h ?? 0, weighTime,
        weight: initial.firstTime && w ? w : undefined, next
      });
      if (res && !res.ok) setError(res.error);
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <StudioHeader step={step} steps={3} title={step === 1 ? 'Choisis ton combattant' : step === 2 ? 'Retouche-le à ton image' : 'Ta fiche de combat'}
        exit={initial.firstTime ? null : next} onBack={() => go((step - 1) as 1 | 2)} />

      <RingScene height={330} place="vestiaire" voile className="border-b-[5px] border-encre">
        <div className="absolute inset-x-0 bottom-3 flex justify-center"><div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}><Fighter cfg={live} title={`Aperçu : ${preset.name}`} /></div></div>
        <div className="stroke-text absolute left-4 right-4 top-3 font-display leading-none">
          <div className="truncate text-[28px] text-soleil">{step === 1 ? preset.name : nickname || preset.name}</div>
          <div className="mt-1 text-[15px]">{b ? `IMC ${String(b).replace('.', ',')} · ${stageLabel(b)}` : step === 1 ? preset.tag : 'Ta silhouette suivra ton IMC réel'}</div>
        </div>
      </RingScene>

      {step === 1 ? (
        <section className="grid grid-cols-3 gap-2 px-4 py-5">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" onClick={() => choosePreset(p.key)} aria-pressed={p.key === presetKey}
              className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border-[3px] border-encre text-center ${p.key === presetKey ? 'bg-soleil text-encre shadow-[0_0_0_3px_#FFD23D,0_8px_0_#140A22]' : 'bg-violet-2 shadow-[0_5px_0_#140A22]'}`}>
              <span className="relative block h-[92px] w-full overflow-hidden border-b-[3px] border-encre bg-[linear-gradient(180deg,#E8287C,#F7893B_60%,#FFD23D)]">
                <span className="absolute left-1/2 top-[-2px] -ml-[52px]"><Fighter cfg={{ ...p.cfg, k: p.k, w: 104 }} /></span>
              </span>
              <span className="grid flex-1 place-items-center px-1 py-1.5 font-display text-[14px] leading-tight">{p.name}</span>
            </button>
          ))}
        </section>
      ) : null}

      {step === 2 ? (
        <section className="flex flex-col gap-4 px-4 py-5">
          <nav className="grid grid-cols-4 gap-1.5" aria-label="Catégories">
            {TABS.map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
                className={`min-h-11 rounded-xl border-[3px] font-display text-[15px] ${tab === t ? 'border-encre bg-soleil text-encre' : 'border-encre bg-violet-2'}`}>{l}</button>
            ))}
          </nav>
          <div className="flex flex-col gap-4">
            {tab === 'peau' && <Swatches title="Teinte de peau" opts={SKIN_OPTIONS} value={cfg.skin} onPick={(v) => set({ skin: v })} />}
            {tab === 'visage' && (<>
              <Pills title="Yeux" opts={EYES_OPTIONS} value={cfg.eyes ?? 'amande'} onPick={(v) => set({ eyes: v as FighterConfig['eyes'] })} />
              <Pills title="Nez" opts={NOSE_OPTIONS} value={cfg.nose ?? 'fin'} onPick={(v) => set({ nose: v as FighterConfig['nose'] })} />
              <Pills title="Lèvres" opts={LIPS_OPTIONS} value={cfg.lips ?? 'fines'} onPick={(v) => set({ lips: v as FighterConfig['lips'] })} />
            </>)}
            {tab === 'coiffure' && (<>
              <Pills title="Coupe" opts={HAIR_STYLE_OPTIONS} value={cfg.hairStyle ?? 'spiky'} onPick={(v) => set({ hairStyle: v as FighterConfig['hairStyle'] })} />
              <Swatches title="Couleur" opts={HAIR_COLOR_OPTIONS} value={cfg.hairColor} onPick={(v) => set({ hairColor: v })} />
            </>)}
            {tab === 'barbe' && <Pills title="Barbe et moustache" opts={BEARD_OPTIONS} value={cfg.beard ?? 'none'} onPick={(v) => set({ beard: v as FighterConfig['beard'] })} />}
            {tab === 'acc' && (
              <div className="flex flex-col gap-2"><span className="label">Accessoires (cumulables)</span>
                <div className="flex flex-wrap gap-1.5">{ACC_OPTIONS.map(([v, l]) => (
                  <button key={v} className="pill min-h-11" aria-pressed={(cfg.acc ?? []).includes(v as never)} onClick={() => toggleAcc(v)}>{l}</button>
                ))}</div>
              </div>
            )}
            {tab === 'tenue' && (<>
              <Pills title="Style de combat" opts={OUTFIT_OPTIONS} value={cfg.outfit ?? 'boxe'}
                onPick={(v) => set({ outfit: v as FighterConfig['outfit'], main: undefined, top: undefined, bottom: undefined, glove: undefined, boot: undefined, trim: undefined })} />
              <Swatches title="Couleur principale" opts={MAIN_COLOR_OPTIONS.map(([c, l]) => [c, l, c])} value={cfg.main} onPick={(v) => set({ main: v, top: undefined, bottom: undefined, glove: undefined })} />
              {cfg.outfit === 'catch' ? <Pills title="Masque" opts={[['non', 'Sans masque'], ['oui', 'Masque de catch']]} value={cfg.mask ? 'oui' : 'non'} onPick={(v) => set({ mask: v === 'oui' })} /> : null}
              {(cfg.outfit ?? 'boxe') === 'boxe' && cfg.base !== 'B' ? <Pills title="Haut" opts={[['non', 'Torse nu'], ['oui', 'Débardeur']]} value={cfg.tank ? 'oui' : 'non'} onPick={(v) => set({ tank: v === 'oui' })} /> : null}
            </>)}
            {tab === 'age' && <Pills title="Âge" opts={AGE_OPTIONS} value={cfg.age ?? 'adulte'} onPick={(v) => set({ age: v as FighterConfig['age'] })} />}
            {tab === 'corps' && (<>
              <Pills title="Silhouette de base" opts={BASE_OPTIONS} value={cfg.base ?? 'A'} onPick={(v) => set({ base: v as 'A' | 'B' })} />
              <p className="text-sm text-lilas">La corpulence ne se choisit pas : elle suit ton IMC réel et s'affine quand ta tendance baisse.</p>
            </>)}
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="flex flex-col gap-8 px-4 py-5">
          <div className="flex flex-col gap-4">
            <SectionTitle>Ton nom de scène</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ton prénom" value={name} onChange={setName} placeholder="Marc" autoComplete="given-name" maxLength={30} />
              <Field label="Surnom" value={nickname} onChange={setNickname} placeholder="Le Bulldozer" maxLength={30} />
            </div>
            <Field label="Nom de ton coup spécial" value={superMove} onChange={setSuperMove} placeholder="La Raclette Volante" maxLength={40} />
            <Field label="Phrase d'entrée, sur tes invitations (facultatif)" value={entrance} onChange={setEntrance} placeholder="Ce soir, je mange léger… et toi aussi !" maxLength={80} />
          </div>
          <div className="flex flex-col gap-4">
            <SectionTitle>Ta pesée</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Taille (cm)" value={height} onChange={setHeight} inputMode="numeric" placeholder="175" />
              <Field label="Ton heure" value={weighTime} onChange={setWeighTime} type="time" />
            </div>
            {initial.firstTime ? (
              <Field label="Ton poids ce matin (kg) : ta première pesée" value={weight} onChange={setWeight} inputMode="decimal" placeholder="82,4" />
            ) : null}
            <p className="text-[13px] leading-snug text-lilas">Taille et poids ne sont jamais montrés aux autres en mode pudique : ils voient des %, des PV et ta silhouette.</p>
          </div>
        </section>
      ) : null}

      <StudioFooter error={error}>
        {step < 3 ? (
          <button type="button" className="btn btn-soleil w-full text-[22px]" onClick={() => go((step + 1) as 2 | 3)}>{step === 1 ? 'CHOISIR ET RETOUCHER' : 'C’EST MOI !'}</button>
        ) : (
          <button type="button" className="btn btn-soleil w-full text-[24px]" disabled={pending || !name || !height} onClick={submit}>{pending ? 'Enregistrement…' : 'MONTER SUR LE RING'}</button>
        )}
      </StudioFooter>
    </div>
  );
}

function Pills({ title, opts, value, onPick }: { title: string; opts: [string, string][]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label">{title}</span>
      <div className="flex flex-wrap gap-1.5">
        {opts.map(([v, l]) => <button key={v} className="pill min-h-11" aria-pressed={value === v} onClick={() => onPick(v)}>{l}</button>)}
      </div>
    </div>
  );
}

function Swatches({ title, opts, value, onPick }: { title: string; opts: [string, string, string][]; value?: string; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label">{title}</span>
      <div className="flex flex-wrap gap-2.5">
        {opts.map(([v, l, c]) => (
          <button key={v} title={l} aria-label={l} aria-pressed={value === v} onClick={() => onPick(v)}
            className="size-11 rounded-full border-[3px] border-encre" style={{ background: c, boxShadow: value === v ? '0 0 0 3px #FFD23D' : 'none' }} />
        ))}
      </div>
    </div>
  );
}
