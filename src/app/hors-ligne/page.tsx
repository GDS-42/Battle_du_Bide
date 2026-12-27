import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logo } from '@/components/ui';

export const metadata = { title: 'Hors ligne' };

// Le service worker ne garde que cette page, pas ses images : la vignette est donc écrite dedans, à la construction de l'app.
const art = `data:image/webp;base64,${readFileSync(join(process.cwd(), 'public/bd/v2/tabouret.webp')).toString('base64')}`;

export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col items-center justify-center gap-4 px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" width={180} height={180} className="sticker" />
      <h1 className="font-display text-[30px] leading-tight">Pause technique</h1>
      <p className="max-w-[300px] text-[16px] leading-snug text-lilas">Pas de réseau. Le ring a besoin d'Internet pour enregistrer ta pesée. Réessaie dès que ça capte.</p>
      <Logo size={30} className="mt-6" />
    </main>
  );
}
