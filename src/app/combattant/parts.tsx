import { BackLink, Icon } from '@/components/ui';

// Pièces communes aux deux studios (combattants dessinés, et tracés par le code). Rendues par eux, donc côté client.

/** En-tête : l'étape, et la flèche de retour (étape précédente, ou sortie du studio quand on y revient depuis le profil). */
export function StudioHeader({ step, steps, title, exit, onBack }: { step: number; steps: number; title: string; exit: string | null; onBack: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b-[3px] border-encre bg-nuit/92 px-4 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur">
      {step > 1 ? (
        <button type="button" onClick={onBack} aria-label="Étape précédente" className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-prune bg-violet text-soleil"><Icon name="back" /></button>
      ) : exit ? <BackLink href={exit} /> : null}
      <div className="min-w-0 flex-1">
        <div className="label">Étape {step} sur {steps}</div>
        <h1 className="truncate font-display text-[22px] leading-tight">{title}</h1>
      </div>
    </header>
  );
}

/** Le bouton de l'étape, toujours sous le pouce. L'erreur s'affiche juste au-dessus : elle ne peut pas passer inaperçue. */
export function StudioFooter({ error, children }: { error: string | null; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto border-t-[3px] border-encre bg-nuit px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
      {error ? <p role="alert" className="mb-2 text-[14px] font-bold text-[#FF8FA3]">{error}</p> : null}
      {children}
    </div>
  );
}

export function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; inputMode?: 'numeric' | 'decimal'; autoComplete?: string; maxLength?: number }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="label">{props.label}</span>
      <input className="field" value={props.value} onChange={(e) => props.onChange(e.target.value)} placeholder={props.placeholder}
        type={props.type ?? 'text'} inputMode={props.inputMode} autoComplete={props.autoComplete} maxLength={props.maxLength} />
    </label>
  );
}
