import type { Metadata } from 'next';
import Link from 'next/link';
import { Facade } from './Facade';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Connexion' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const expired = sp.erreur === 'lien';
  // On arrive ici après « Relever le défi » : la page le dit, pour qu'on sache que rien n'est perdu.
  const invited = sp.next?.startsWith('/b/');
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <Facade says={expired ? 'Raté\u00a0! Ce lien est périmé.' : 'Ton e-mail, et je t’ouvre.'} />
      <section className="flex flex-col gap-4 px-5 pb-10 pt-6">
        <div>
          <h1 className="font-display text-[30px] leading-tight">{invited ? 'Ton défi t’attend' : 'Monte sur le ring'}</h1>
          <p className="mt-1 text-[15px] leading-snug text-lilas">Pas de mot de passe : on t'envoie un lien magique par e-mail. Première fois ? Ton compte se crée tout seul.</p>
        </div>
        {expired ? (
          <p role="alert" className="rounded-xl border-2 border-rouge bg-rouge/25 px-4 py-3 text-[14px]">Ce lien a expiré ou a déjà servi. Demande-en un nouveau.</p>
        ) : null}
        <LoginForm next={sp.next ?? ''} />
        <Link href="/aide" className="grid min-h-11 place-items-center text-[15px] font-bold text-lilas underline">Comment ça marche ?</Link>
      </section>
    </main>
  );
}
