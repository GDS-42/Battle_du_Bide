// Sport du jour : les activités proposées. Pur, partagé par le schéma, l'action et l'écran.
import type { StickerName } from './art';

export const SPORT_KINDS = ['marche', 'course', 'velo', 'muscu', 'natation', 'collectif', 'yoga', 'autre'] as const;
export type SportKind = (typeof SPORT_KINDS)[number];

export interface SportInfo {
  /** Nom sur le bouton. */
  label: string;
  /** Complément de « a fait du sport : … » dans le fil du ring. */
  text: string;
  /** Vignette du bouton. */
  art: StickerName;
}

export const SPORTS: Record<SportKind, SportInfo> = {
  marche: { label: 'Marche', text: 'une bonne marche', art: 'marche' },
  course: { label: 'Course', text: 'course à pied', art: 'course' },
  velo: { label: 'Vélo', text: 'vélo', art: 'velo' },
  muscu: { label: 'Muscu', text: 'musculation', art: 'muscu' },
  natation: { label: 'Natation', text: 'natation', art: 'natation' },
  collectif: { label: 'Sport co', text: 'sport collectif', art: 'ballon' },
  yoga: { label: 'Yoga, gym', text: 'yoga ou gym', art: 'yoga' },
  autre: { label: 'Autre', text: 'une séance maison', art: 'gourde' }
};

/** Durée à partir de laquelle une séance compte. Déclaratif : on se fait confiance, comme pour la balance. */
export const SPORT_MIN_MINUTES = 20;

export function isSportKind(v: unknown): v is SportKind {
  return typeof v === 'string' && (SPORT_KINDS as readonly string[]).includes(v);
}
