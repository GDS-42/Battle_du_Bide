import type { Metadata } from 'next';
import { confirmLogin } from '@/app/actions/auth';
import { Facade } from '@/app/connexion/Facade';

export const metadata: Metadata = { title: 'Connexion' };

// Le lien ne se consomme qu'au clic (POST) : les antivirus de messagerie qui « visitent » les liens ne le grillent pas.
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <Facade says={'Ah, c’est toi\u00a0! Entre.'} />
      <form action={confirmLogin} className="flex flex-col gap-5 px-5 pb-10 pt-6">
        <div>
          <h1 className="font-display text-[30px] leading-tight">Prêt à entrer ?</h1>
          <p className="mt-1 text-[15px] leading-snug text-lilas">Ton nom est sur la liste. Pousse la porte.</p>
        </div>
        <input type="hidden" name="token" value={token} />
        <button className="btn btn-soleil w-full text-[24px]">ME CONNECTER</button>
      </form>
    </main>
  );
}
