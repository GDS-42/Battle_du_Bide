import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { battles } from '@/lib/db/schema';
import { battleStatus, battleToday, displayName, fighterFor, loadBundle, type MemberRow } from '@/lib/battles';
import type { StickerName } from '@/lib/art';
import { rewardsFor } from '@/lib/career';
import { BD_KEYS, poseFor } from '@/lib/fighter/bd';
import { fighterStyle } from '@/lib/look';
import { joinBattle } from '@/app/actions/battle';
import { Fighter } from '@/components/Fighter';
import { Portrait } from '@/components/Portrait';
import { Burst, Ribbon, RingScene, SectionTitle, Sticker } from '@/components/ui';
import { formatEuros } from '@/lib/engine/stakes';
import { now, prettyDate } from '@/lib/time';
import { Mystere } from '@/components/Mystere';

const FORMAT = { duel: 'Duel', tournoi: 'Tournoi', equipes: 'Équipes de 2' } as const;
const FORMAT_ART = { duel: 'gants', tournoi: 'coupe', equipes: 'masque' } as const;

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const [b] = await db.select().from(battles).where(eq(battles.code, code.toUpperCase())).limit(1);
  return { title: b ? `Défi : ${b.name}` : 'Invitation', description: 'Tu es défié sur Battle du Bide. Que le meilleur perde !' };
}

/** L'invitation : une affiche de combat. C'est la première image du jeu pour celui qui reçoit le lien. */
export default async function InvitePage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { code } = await params;
  const { erreur } = await searchParams;
  const [row] = await db.select().from(battles).where(eq(battles.code, code.toUpperCase())).limit(1);
  if (!row) notFound();
  const bundle = (await loadBundle(row.id))!;
  const b = bundle.battle, at = now(), today = battleToday(b, at);
  const closed = battleStatus(b, at) !== 'warmup';
  const host = bundle.members.find((m) => m.userId === b.createdBy) ?? bundle.members[0];
  const rewards = await rewardsFor(bundle.members.map((m) => m.userId), at);
  const user = await currentUser();
  const style = await fighterStyle();
  // Poids jamais transmis ici : la page est publique, la corpulence d'un joueur ne s'y devine pas.
  const look = (m: MemberRow) => fighterFor(m.user, null, {}, rewards.get(m.userId), style);
  const member = user && bundle.members.some((m) => m.userId === user.id);
  const free = Math.max(0, b.maxPlayers - bundle.members.length);
  const open = !closed && free > 0 && !member;
  const counts = new Map<number, number>();
  for (const m of bundle.members) counts.set(m.team ?? 1, (counts.get(m.team ?? 1) ?? 0) + 1);
  const teams = b.format === 'equipes' ? Array.from({ length: b.maxPlayers / 2 }, (_, i) => i + 1) : [];
  const teamName = (t: number) => b.teamNames?.[String(t)] ?? `Équipe ${t}`;
  const firstFree = teams.find((t) => (counts.get(t) ?? 0) < 2);

  const name = host ? displayName(host.user).toUpperCase() : 'ON';
  const hostLook = host ? look(host) : null;
  const rival = BD_KEYS.find((k) => k !== hostLook?.sprite?.who && k !== 'fusee') ?? 'tornado';

  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <RingScene height={460} voile className="[container-type:inline-size]">
        <div className="absolute inset-x-0 top-[max(16px,env(safe-area-inset-top))] z-10 flex flex-col items-center text-center">
          <Ribbon>INVITATION AU RING</Ribbon>
          {/* Le prénom remplit l'affiche : plus il est long, plus il rapetisse, sur une seule ligne. */}
          <h1 className="extrude mt-3 -skew-x-[8deg]">
            <span className="block whitespace-nowrap" style={{ fontSize: `min(64px, ${(122 / Math.max(3, name.length)).toFixed(1)}cqw)` }}>{name}</span>
            <span className="block whitespace-nowrap text-[min(46px,11.5cqw)]">TE DÉFIE&nbsp;!</span>
          </h1>
        </div>
        {/* Les plus grands sont un peu réduits : leur tête passerait sous le titre. */}
        <div className="absolute bottom-[18px] left-[max(-26px,50%-214px)]" aria-hidden>
          <div className="bdx-idle" style={{ transformOrigin: '50% 94%' }}>{hostLook ? <Fighter cfg={{ ...hostLook, w: hostLook.sprite && poseFor(hostLook.sprite.who, 'garde').meta.h > 188 ? 196 : 212 }} /> : null}</div>
        </div>
        <div className="absolute bottom-[34px] right-[max(-24px,50%-206px)]">
          <div className="bdx-idle" style={{ transformOrigin: '50% 94%', animationDelay: '-.8s' }}><Mystere bd={style === 'bd'} who={rival} w={188} /></div>
        </div>
        <div className="absolute bottom-[104px] left-1/2 -translate-x-1/2 scale-[.8] [&_.stroke-text]:text-[44px]!" aria-hidden><Burst text="VS" /></div>
      </RingScene>

      <section className="flex flex-1 flex-col gap-6 px-4 pb-8">
        {/* Les conditions du combat, d'un coup d'œil. */}
        <div className="affiche z-10 -mt-5 px-4 pb-4 pt-3.5">
          <h2 className="text-balance break-words text-center font-display text-[24px] leading-tight">«&nbsp;{b.name}&nbsp;»</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-2 gap-y-3">
            <Clause art={FORMAT_ART[b.format]} k={FORMAT[b.format]} v={`${b.rounds} semaines`} />
            <Clause art="cloche" k={b.startDate === today ? 'Ce soir' : prettyDate(b.startDate, false)} v="premier combat" />
            <Clause art="reveil" k={b.fightTime.replace(':', ' h ')} v="chaque soir" />
            {b.potAmount ? <Clause art="cagnotte" k={`${formatEuros(b.potAmount)} chacun`} v={b.potMode === 'objectif' ? `objectif −${String(b.potObjective).replace('.', ',')}\u00a0%` : 'le vainqueur rafle tout'} />
              : !b.stakeText ? <Clause art="lauriers" k="L'honneur" v="et la ceinture" /> : <Clause art="ceinture" k="La ceinture" v="au vainqueur" />}
            {b.stakeText ? <Clause wide art="serviette" k={b.stakeText} v="le gage" /> : null}
          </dl>
        </div>

        {/* Ce que dit l'hôte, puis qui est déjà là. */}
        {host ? (
          <div className="flex items-end gap-3">
            <Portrait cfg={look(host)} size={58} expr={closed ? 'rire' : 'defi'} />
            <p className="bulle min-w-0 break-words font-bold">{host.user.entrance?.trim() || 'Que le meilleur perde !'}</p>
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          <SectionTitle right={`${bundle.members.length} sur ${b.maxPlayers}`}>Déjà sur le ring</SectionTitle>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
            {bundle.members.map((m) => (
              <li key={m.userId} className="flex min-w-0 flex-col items-center gap-1 text-center">
                <Portrait cfg={look(m)} size={64} />
                <span className="w-full truncate font-display text-[15px] leading-tight">{displayName(m.user)}</span>
                {teams.length ? <span className="-mt-1 w-full truncate text-[12px] text-lilas">{teamName(m.team ?? 1)}</span> : null}
              </li>
            ))}
            {closed ? null : Array.from({ length: free }, (_, i) => (
              <li key={i} className="flex min-w-0 flex-col items-center gap-1 text-center">
                <span aria-hidden className={`grid size-16 place-items-center rounded-full border-[3px] border-dashed font-sans text-[28px] font-black italic ${i ? 'border-prune text-prune' : 'border-soleil text-soleil'}`}>?</span>
                <span className={`font-display text-[15px] leading-tight ${i ? 'sr-only' : 'text-soleil'}`}>{i ? 'place libre' : member ? 'à prendre' : 'toi ?'}</span>
              </li>
            ))}
          </ul>
        </div>

        {open && teams.length ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="titre mb-3">Choisis ton camp</legend>
            <div className="grid grid-cols-2 gap-2">
              {teams.map((t) => {
                const n = counts.get(t) ?? 0;
                return (
                  <label key={t} className="relative flex min-h-16 cursor-pointer flex-col justify-center rounded-2xl border-[3px] border-encre bg-violet-2 px-3 py-2 has-checked:bg-soleil has-checked:text-encre has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-soleil">
                    <input type="radio" name="team" value={t} form="rejoindre" className="sr-only" disabled={n >= 2} defaultChecked={t === firstFree} />
                    <span className="truncate font-display text-[17px] leading-tight">{teamName(t)}</span>
                    <span className="text-[13px]">{n >= 2 ? 'complète' : n === 1 ? 'il manque un équipier' : 'deux places'}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        <p className="text-[15px] leading-snug text-lilas">
          Battle du Bide : une battle entre amis pour perdre du poids. <b className="text-creme">Tes kilos en moins deviennent des coups contre tes potes.</b>{' '}
          <Link href="/aide" className="whitespace-nowrap font-bold text-soleil underline">Comment ça marche&nbsp;?</Link>
        </p>
      </section>

      {/* Le bouton reste sous le pouce : on peut relever le défi dès la première seconde. */}
      <div className="sticky bottom-0 z-20 border-t-[3px] border-encre bg-nuit px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
        {erreur === 'complet' ? <Closed>Le ring est complet.</Closed> : null}
        {member ? (
          <Link href={`/battles/${b.id}`} className="btn btn-soleil w-full text-[24px]">ENTRER SUR LE RING</Link>
        ) : closed ? (
          <Closed>Les inscriptions sont closes : le premier combat a eu lieu. Demande une revanche pour la prochaine&nbsp;!</Closed>
        ) : !free ? (erreur === 'complet' ? null : <Closed>Le ring est complet : {bundle.members.length} joueurs sur {b.maxPlayers}.</Closed>) : (
          <form id="rejoindre" action={joinBattle} className="flex flex-col gap-2">
            <input type="hidden" name="code" value={b.code} />
            <button className="btn btn-soleil w-full text-[25px]">RELEVER LE DÉFI</button>
            {!user ? <p className="text-center text-[13px] text-lilas">Juste ton e-mail, puis tu crées ton combattant.</p> : null}
          </form>
        )}
      </div>
    </main>
  );
}

/** Une condition du combat : sa vignette, l'essentiel en gros, la précision en petit. */
function Clause({ art, k, v, wide }: { art: StickerName; k: string; v: string; wide?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2 ${wide ? 'col-span-2' : ''}`}>
      <Sticker name={art} size={46} className="max-[359px]:size-9" />
      <div className="flex min-w-0 flex-col-reverse">
        <dt className="text-[13px] leading-tight">{v}</dt>
        <dd className="break-words font-display text-[18px] leading-[1.1]">{k}</dd>
      </div>
    </div>
  );
}

function Closed({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-3 text-[14px] leading-snug">
      <Sticker name="cadenas" size={44} />
      <span>{children}</span>
    </p>
  );
}
