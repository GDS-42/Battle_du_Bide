'use client';
import { useActionState } from 'react';
import { requestLink, type LoginState } from '@/app/actions/auth';

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLink, { ok: false });
  if (state.ok) {
    return (
      <div className="affiche flex flex-col gap-2 p-5" role="status">
        <h2 className="font-display text-[25px] leading-tight">Vérifie ta boîte mail</h2>
        <p className="text-[15px] leading-snug">Un lien de connexion part vers <b className="break-words">{state.email}</b>. Il est valable 20 minutes.</p>
        {state.devLink ? (
          <div className="mt-1 rounded-xl border-2 border-dashed border-encre p-3 text-[14px]">
            <div className="mb-1 text-[12px] font-bold uppercase tracking-[.08em]">Mode test : pas de serveur mail configuré</div>
            <a href={state.devLink} className="flex min-h-11 items-center font-bold underline">Ouvrir le lien de connexion</a>
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-2">
        <span className="label">Ton e-mail</span>
        <input className="field" type="email" name="email" required autoComplete="email" inputMode="email" placeholder="toi@exemple.fr" />
      </label>
      {state.error ? <p role="alert" className="text-[14px] text-[#FF8FA3]">{state.error}</p> : null}
      <button className="btn btn-soleil w-full text-[22px]" disabled={pending}>{pending ? 'Envoi…' : 'RECEVOIR MON LIEN'}</button>
    </form>
  );
}
