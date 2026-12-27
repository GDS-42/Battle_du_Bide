'use client';
import { useState } from 'react';
import { Icon, Sticker } from './ui';

/** Le défi à envoyer, tant qu'il reste de la place sur le ring. */
export function InviteBox({ url, name, note }: { url: string; name: string; note?: string }) {
  const [copied, setCopied] = useState(false);
  const [signalHint, setSignalHint] = useState(false);
  const text = `Je te défie sur Battle du Bide : « ${name} ». Que le meilleur perde ! ${url}`;
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Battle du Bide', text, url }); return; } catch {} }
    await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  // Signal n'accepte pas de message pré-rempli par URL : on passe par la feuille de partage
  // (texte seul, le lien est dedans), sinon on copie le message à coller dans Signal.
  const signal = async () => {
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setSignalHint(true); setTimeout(() => setSignalHint(false), 2500);
  };
  return (
    <section className="affiche flex flex-col gap-3 p-4" aria-labelledby="invite-title">
      <div className="flex items-center gap-3">
        <Sticker name="sifflet" size={64} className="-my-1 -ml-1" />
        <div className="min-w-0">
          <h2 id="invite-title" className="font-display text-[23px] leading-tight">Défie tes potes</h2>
          <p className="text-[14px] leading-snug">Envoie-leur ce lien : il ouvre l'affiche du combat.</p>
        </div>
      </div>
      <div className="break-all rounded-xl border-2 border-dashed border-encre/50 bg-white/50 px-3 py-2 text-[13px]">{url}</div>
      <div className="grid grid-cols-[1.4fr_1fr] gap-2">
        <button type="button" className="btn btn-soleil px-2" onClick={share}><Icon name="share" size={20} />{copied ? 'Copié !' : 'DÉFIER'}</button>
        <button type="button" className="btn btn-violet px-2 text-[17px]" onClick={signal}>Signal</button>
      </div>
      {signalHint ? <p role="status" className="text-[14px] font-bold">Message copié : colle-le dans Signal.</p> : null}
      {note ? <p className="text-[13px] leading-snug">{note}</p> : null}
    </section>
  );
}
