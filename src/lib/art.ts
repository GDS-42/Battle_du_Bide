// Dessins peints du jeu, hors combattants : vignettes et décors. Pur, partagé par le moteur des badges et les écrans.
// Un fichier publié n'est jamais réécrit : un dessin modifié part dans un nouveau dossier de version.

/** Vignettes autocollantes (`/bd/v2/<nom>.webp`, 180 × 180, fond transparent, liseré blanc). */
export const STICKERS = [
  'flamme', 'gants', 'metronome', 'eclair', 'bouclier', 'cloche', 'ceinture', 'coupe',
  'marche', 'course', 'velo', 'muscu', 'natation', 'ballon', 'yoga', 'gourde', 'sifflet',
  'crochet', 'poids', 'marches', 'escabeau', 'etoiles', 'masque', 'fusee', 'lauriers', 'serviette',
  'bronze', 'argent', 'or', 'uppercut', 'tabouret', 'micro', 'reveil', 'cadenas', 'cagnotte', 'jab', 'hamac'
] as const;
export type StickerName = (typeof STICKERS)[number];
export const stickerUrl = (name: StickerName) => `/bd/v2/${name}.webp`;

/** Le ring, selon le palier de la flamme : nu, braseros, fanions et projecteurs, cordes d'or et feu d'artifice. */
export const RING_DECORS = ['/bd/v1/decor.jpg', '/bd/v2/decor-feu.jpg', '/bd/v2/decor-fete.jpg', '/bd/v2/decor-or.jpg'] as const;
export const ringDecor = (flame: number) => RING_DECORS[Math.max(0, Math.min(RING_DECORS.length - 1, Math.round(flame)))];

/** Les autres lieux : le vestiaire (la pesée, le profil) et la façade de la salle (la porte d'entrée du jeu). */
export const PLACES = { vestiaire: '/bd/v2/vestiaire.jpg', salle: '/bd/v2/salle.jpg' } as const;
export type Place = 'ring' | keyof typeof PLACES;
