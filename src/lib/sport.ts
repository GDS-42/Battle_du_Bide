// Sport du jour : les activités proposées. Pur, partagé par le schéma, l'action et l'écran.

export const SPORT_KINDS = ['marche', 'course', 'velo', 'muscu', 'natation', 'collectif', 'yoga', 'autre'] as const;
export type SportKind = (typeof SPORT_KINDS)[number];

export interface SportInfo {
  /** Nom sur le bouton. */
  label: string;
  /** Complément de « a fait du sport : … » dans le fil du ring. */
  text: string;
  /** Nom d'une icône de `components/ui`. */
  icon: 'walk' | 'run' | 'bike' | 'dumbbell' | 'swim' | 'ball' | 'yoga' | 'plus';
}

export const SPORTS: Record<SportKind, SportInfo> = {
  marche: { label: 'Marche', text: 'une bonne marche', icon: 'walk' },
  course: { label: 'Course', text: 'course à pied', icon: 'run' },
  velo: { label: 'Vélo', text: 'vélo', icon: 'bike' },
  muscu: { label: 'Muscu', text: 'musculation', icon: 'dumbbell' },
  natation: { label: 'Natation', text: 'natation', icon: 'swim' },
  collectif: { label: 'Sport co', text: 'sport collectif', icon: 'ball' },
  yoga: { label: 'Yoga, gym', text: 'yoga ou gym', icon: 'yoga' },
  autre: { label: 'Autre', text: 'une séance maison', icon: 'plus' }
};

/** Durée à partir de laquelle une séance compte. Déclaratif : on se fait confiance, comme pour la balance. */
export const SPORT_MIN_MINUTES = 20;

export function isSportKind(v: unknown): v is SportKind {
  return typeof v === 'string' && (SPORT_KINDS as readonly string[]).includes(v);
}
