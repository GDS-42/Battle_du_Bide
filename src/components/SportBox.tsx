'use client';
import { useRef, useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { cancelSport, logSport } from '@/app/actions/sport';
import { SPORT_KINDS, SPORT_MIN_MINUTES, SPORTS, type SportKind } from '@/lib/sport';
import { Icon, Sticker } from './ui';

/**
 * Sport du jour : une séance par jour, déclarée d'un geste. Elle ajoute un uppercut au prochain combat.
 * `counts` : la séance frappe ce soir, demain (la cloche a déjà sonné), ou nulle part (pas de battle en cours).
 * Deux présentations, une seule feuille de choix : la bande (écrans de pesée) et la tuile (carte « Ce soir » du ring).
 */
export function SportBox({ done, canCancel, counts, damage, tile = false }: { done: SportKind | null; canCancel: boolean; counts: 'soir' | 'demain' | null; damage: number; tile?: boolean }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [busy, start] = useTransition();
  const [picked, setPicked] = useState<SportKind | null>(null);
  const [failed, setFailed] = useState(false);
  const when = counts === 'soir' ? 'ce soir' : counts === 'demain' ? 'demain soir' : null;
  const open = () => sheet.current?.showModal();
  const close = () => sheet.current?.close();

  // Sans réseau, l'envoi échoue : on le dit dans la feuille, l'écran reste en place.
  const send = (job: () => Promise<void>) => {
    setFailed(false);
    start(async () => {
      try { await job(); close(); } catch (e) { unstable_rethrow(e); setFailed(true); }
      setPicked(null);
    });
  };
  const log = (kind: SportKind) => {
    setPicked(kind);
    const f = new FormData();
    f.set('kind', kind);
    send(() => logSport(f));
  };

  const gain = when ? `+${damage} PV ${when}` : 'compte pour tes badges';
  return (
    <>
      {tile ? (
        <button type="button" onClick={open} aria-haspopup="dialog" className="tuile" data-ton={done ? 'cyan' : undefined}>
          <Sticker name={done ? SPORTS[done].art : 'uppercut'} size={58} />
          <strong>{done ? SPORTS[done].label : 'Sport'}</strong>
          <small className={done ? '' : 'text-cyan'}>{when ? `+${damage} PV${counts === 'demain' ? ' demain' : ''}` : 'pour tes badges'}</small>
          {done ? <span className="sr-only">Séance déclarée</span> : null}
          {done ? <Tick /> : null}
        </button>
      ) : (
        <button type="button" onClick={open} aria-haspopup="dialog" className={`sport ${done ? 'sport-done' : ''}`}>
          <Sticker name={done ? SPORTS[done].art : 'uppercut'} size={54} />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[19px] leading-tight">{done ? 'Sport du jour : c’est fait !' : 'Du sport aujourd’hui ?'}</span>
            <span className="block text-[13.5px] leading-snug">{done ? <>{SPORTS[done].label} · {gain}</> : when ? <>Un uppercut en plus : <b className="text-cyan">{gain}</b></> : 'Chaque séance compte pour tes badges.'}</span>
          </span>
          <Icon name={done ? 'check' : 'plus'} size={26} className="shrink-0" />
        </button>
      )}

      <dialog ref={sheet} className="feuille" aria-label="Sport du jour" onClick={(e) => { if (e.target === sheet.current) close(); }}>
        <div className="feuille-corps flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-display text-[24px] leading-tight">{done ? 'Séance du jour' : 'Tu as fait quoi ?'}</div>
              <p className="text-[14px] leading-snug text-lilas">{done
                ? `${SPORTS[done].label} : ${gain}.`
                : <>Au moins {SPORT_MIN_MINUTES} minutes, et ça compte : <b className="text-cyan">{gain}</b>. Une séance par jour, le repos fait aussi partie du jeu.</>}</p>
            </div>
            <button type="button" onClick={close} aria-label="Fermer" className="pill size-11 shrink-0 px-0 text-[18px]">×</button>
          </div>
          {done ? (
            canCancel
              ? <button type="button" disabled={busy} onClick={() => send(cancelSport)} className="btn btn-ghost w-full text-base">Retirer cette séance</button>
              : <p className="text-[14px] text-lilas">Un combat l’a déjà jouée : elle est acquise.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {SPORT_KINDS.map((k) => (
                <button key={k} type="button" disabled={busy} onClick={() => log(k)} aria-label={`Déclarer : ${SPORTS[k].label}`}
                  className={`sport-kind ${picked === k ? 'is-picked' : ''}`}>
                  <Sticker name={SPORTS[k].art} size={50} />
                  <span>{SPORTS[k].label}</span>
                </button>
              ))}
            </div>
          )}
          {failed ? <p role="alert" className="text-[14px] text-[#FF8FA3]">Pas de réseau : rien n’a été envoyé. Réessaie dans un instant.</p> : null}
        </div>
      </dialog>
    </>
  );
}

/** Coche posée au coin d'une tuile faite. */
export function Tick() {
  return (
    <span aria-hidden className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border-[3px] border-encre bg-creme text-encre"><Icon name="check" size={15} /></span>
  );
}
