'use client';
import { useState, useTransition } from 'react';
import { cancelSport, logSport } from '@/app/actions/sport';
import { SPORT_KINDS, SPORT_MIN_MINUTES, SPORTS, type SportKind } from '@/lib/sport';
import { Icon } from './ui';

/**
 * Sport du jour : une séance par jour, déclarée d'un geste. Elle ajoute un uppercut au prochain combat.
 * `counts` : la séance frappe ce soir, demain (la cloche a déjà sonné), ou nulle part (pas de battle en cours).
 */
export function SportBox({ done, canCancel, counts, damage }: { done: SportKind | null; canCancel: boolean; counts: 'soir' | 'demain' | null; damage: number }) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [picked, setPicked] = useState<SportKind | null>(null);
  const when = counts === 'soir' ? 'ce soir' : counts === 'demain' ? 'demain soir' : null;

  const log = (kind: SportKind) => start(async () => {
    setPicked(kind);
    const f = new FormData();
    f.set('kind', kind);
    await logSport(f);
    setOpen(false);
    setPicked(null);
  });

  if (done) {
    return (
      <section className="sport sport-done" aria-label="Sport du jour">
        <span className="sport-disc"><Icon name={SPORTS[done].icon} size={26} /></span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[18px] leading-tight">Sport du jour : c’est fait !</div>
          <div className="text-[13px] leading-snug">{when ? <>Uppercut chargé : <b>+{damage} PV {when}</b>.</> : 'Séance comptée pour tes badges.'}</div>
        </div>
        {canCancel ? (
          <button type="button" disabled={busy} onClick={() => start(() => cancelSport())} className="min-h-11 shrink-0 px-1 text-[13px] font-bold underline">Annuler</button>
        ) : <Icon name="check" size={24} className="shrink-0" />}
      </section>
    );
  }

  return (
    <section className="sport flex-wrap" aria-label="Sport du jour">
      <span className="sport-disc"><Icon name="run" size={26} /></span>
      <div className="min-w-0 flex-1">
        <div className="font-display text-[18px] leading-tight">Du sport aujourd’hui ?</div>
        <div className="text-[13px] leading-snug text-lilas">{when ? <>Un uppercut en plus : <b className="text-cyan">+{damage} PV {when}</b>.</> : 'Chaque séance compte pour tes badges.'}</div>
      </div>
      <button type="button" aria-expanded={open} aria-controls="choix-sport" onClick={() => setOpen(!open)} className="btn btn-cyan min-h-11 shrink-0 px-3.5 text-[16px]">{open ? 'FERMER' : 'J’AI BOUGÉ'}</button>
      {open ? (
        <div id="choix-sport" className="flex w-full flex-col gap-2 pt-1">
          <div className="grid grid-cols-4 gap-2">
            {SPORT_KINDS.map((k) => (
              <button key={k} type="button" disabled={busy} onClick={() => log(k)} aria-label={`Déclarer : ${SPORTS[k].label}`}
                className={`sport-kind ${picked === k ? 'is-picked' : ''}`}>
                <Icon name={SPORTS[k].icon} size={26} />
                <span>{SPORTS[k].label}</span>
              </button>
            ))}
          </div>
          <p className="text-[12.5px] leading-snug text-lilas">Au moins {SPORT_MIN_MINUTES} minutes, et ça compte. Une séance par jour : le repos fait aussi partie du jeu.</p>
        </div>
      ) : null}
    </section>
  );
}
