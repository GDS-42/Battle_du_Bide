'use client';
import { useEffect } from 'react';
import { Sticker } from '@/components/ui';

/** Filet de sécurité : une page qui échoue (réseau coupé, serveur en redémarrage) se relance d'un bouton, en français. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col items-center justify-center gap-4 px-6 text-center">
      <Sticker name="tabouret" size={128} />
      <h1 className="font-display text-[30px] leading-tight">Petit coup de mou</h1>
      <p className="text-[15px] leading-snug text-lilas">La page n’a pas pu s’afficher. Vérifie ta connexion, puis réessaie : rien n’est perdu.</p>
      <button type="button" onClick={() => retry()} className="btn btn-soleil w-full max-w-[320px] text-[20px]">RÉESSAYER</button>
      <a href="/battles" className="text-soleil underline">Retour à mes battles</a>
    </main>
  );
}
