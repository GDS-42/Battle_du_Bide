'use client';
import { useActionState, useEffect, useState } from 'react';
import { updateSettings, type SettingsState } from '@/app/actions/profile';
import { subscribePush } from '@/components/PushPrompt';
import { Icon } from '@/components/ui';
import { play, setSoundOn, soundOn } from '@/lib/sound';

export function SettingsForm({ weighTime, notifyOn, timezone, vapidKey, pushDevices }: {
  weighTime: string; notifyOn: boolean; timezone: string; vapidKey: string | null; pushDevices: number;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateSettings, {});
  const [sound, setSound] = useState(true);
  const [push, setPush] = useState<'idle' | 'ok' | 'ko' | 'unsupported'>('idle');
  const [tz, setTz] = useState(timezone);
  useEffect(() => {
    setSound(soundOn());
    try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || timezone); } catch {}
    if (!('Notification' in window) || !('PushManager' in window)) setPush('unsupported');
    else if (Notification.permission === 'granted' && pushDevices > 0) setPush('ok');
  }, [pushDevices, timezone]);

  return (
    <div className="card px-4 pb-4 pt-2">
    {/* Hors du formulaire : ce réglage reste sur l'appareil et prend effet tout de suite. Dedans, « Enregistrer » le rallumait à l'écran. */}
    <Switch title="Sons du ring" sub="cloche, coups et public" checked={sound}
      onChange={(e) => { const v = e.target.checked; setSound(v); setSoundOn(v); if (v) play('cloche', true); }} />
    <form action={action} className="flex flex-col gap-1 border-t-2 border-prune/60">
      <input type="hidden" name="timezone" value={tz} />
      <label className={ROW}>
        <Line title="Heure de pesée" sub="ton rappel du matin" />
        <input className="field w-[138px] shrink-0 px-3 font-bold" type="time" name="weighTime" defaultValue={weighTime} required />
      </label>
      <Switch name="notifyOn" defaultChecked={notifyOn} title="Notifications" sub="rappel, combat prêt, série en danger" />
      {/* L'activation sur l'appareil reste toujours visible : sans elle, l'interrupteur du dessus n'envoie rien. */}
      <div className="py-2.5 text-[13.5px] leading-snug">
        {!vapidKey ? <p className="text-lilas">Les notifications ne sont pas configurées sur ce serveur.</p>
          : push === 'ok' ? <p className="flex items-center gap-2 text-neon"><Icon name="bell" size={18} /> Notifications actives sur cet appareil.</p>
          : push === 'unsupported' ? <p className="text-lilas">Sur iPhone : ajoute l'app à l'écran d'accueil (Partager → Sur l'écran d'accueil) pour recevoir les notifications.</p>
          : (
            <button type="button" className="btn btn-cyan mb-1 min-h-12 w-full text-base" onClick={async () => setPush((await subscribePush(vapidKey)) ? 'ok' : 'ko')}>
              <Icon name="bell" size={18} /> Activer sur cet appareil
            </button>
          )}
        {push === 'ko' ? <p role="alert" className="mt-2 text-[#FF8FA3]">Permission refusée : autorise les notifications dans les réglages du navigateur.</p> : null}
      </div>
      {state.error ? <p role="alert" className="text-sm text-[#FF8FA3]">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-neon">Réglages enregistrés.</p> : null}
      <button className="btn btn-violet mt-2 min-h-12 text-base" disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>
    </div>
  );
}

const ROW = 'relative flex min-h-[60px] items-center gap-3 py-2';

function Line({ title, sub }: { title: string; sub: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-[15.5px] font-bold leading-tight">{title}</span>
      <span className="block text-[13px] leading-snug text-lilas">{sub}</span>
    </span>
  );
}

/** Interrupteur : une vraie case à cocher (clavier, lecteur d'écran, formulaire), habillée en bouton de borne. */
function Switch({ title, sub, ...input }: { title: string; sub: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'>) {
  return (
    <label className={`${ROW} cursor-pointer`}>
      <Line title={title} sub={sub} />
      <input {...input} type="checkbox" role="switch" className="peer sr-only" />
      <span aria-hidden className="h-[34px] w-[60px] shrink-0 rounded-full border-[3px] border-encre bg-encre p-[3px] shadow-[inset_0_0_0_2px_#5A2A7A] transition-colors after:block after:size-[22px] after:rounded-full after:bg-lilas after:transition-transform peer-checked:bg-soleil peer-checked:shadow-none peer-checked:after:translate-x-[26px] peer-checked:after:bg-encre peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-soleil" />
    </label>
  );
}
