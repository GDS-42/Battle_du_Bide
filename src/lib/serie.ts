// Ce que risque la série d'un joueur ce soir s'il ne se pèse pas. Pur : l'alerte dit la vérité du moteur, rien de plus.
import { RULES } from './engine/rules';
import type { PlayerDay } from './engine/types';

/** Série à partir de laquelle on prévient (en dessous, il n'y a pas grand-chose à perdre). */
export const ALERT_FROM = 3;

/**
 * Notification à envoyer une heure avant le combat, ou null si rien n'est en jeu. `day` : le jour du joueur tel que le
 * moteur le calcule sans pesée ; `combo` : sa série de la veille ; `time` : heure du combat, « 21 h 00 ».
 */
export function serieAlert(day: PlayerDay | null, combo: number, time: string): { title: string; body: string } | null {
  if (!day || combo < ALERT_FROM || day.attack.weighed || day.attack.late) return null;
  if (day.attack.off) {
    // Premier jour off : rien à perdre, on ne dérange pas. Au second, demain la série sera vraiment en jeu.
    return day.missed >= RULES.OFF_MAX ? { title: 'Dernier jour off', body: `Ce soir ton jab part encore tout seul. Demain, une pesée garde ton combo ×${combo}.` } : null;
  }
  if (day.attack.gardeUsed) return { title: 'Ta garde va encaisser', body: `Sans pesée avant ${time}, une garde protège ton combo ×${combo}, mais pas de coup ce soir.` };
  return { title: 'Série en danger !', body: `Ton combo ×${combo} saute si tu ne te pèses pas avant ${time}.` };
}

/**
 * Où en est un joueur qui ne s'est pas encore pesé aujourd'hui : ce qui se passera ce soir s'il ne le fait pas.
 * Null s'il s'est pesé, ou s'il n'a rien à perdre (aucune pesée jusqu'ici, série à zéro).
 */
export function offStatus(day: PlayerDay | null, combo: number): { tone: 'calme' | 'alerte'; title: string; text: string } | null {
  if (!day || day.attack.weighed || day.attack.late) return null;
  const serie = combo > 1 ? `ton combo ×${combo}` : 'ta série';
  if (day.attack.off) {
    const last = day.missed >= RULES.OFF_MAX;
    return {
      tone: 'calme',
      title: last ? 'Dernier jour off' : 'Jour off possible',
      text: `Sans pesée ce soir, ton jab part tout seul (${day.attack.jab} PV) et ${serie} ne bouge pas.${last ? ' Demain, il faudra te peser.' : ''}`
    };
  }
  if (day.attack.gardeUsed) return { tone: 'alerte', title: 'Ta garde va encaisser', text: `Sans pesée ce soir, une garde protège ${serie}, mais ton jab ne part plus.` };
  if (combo > 0) return { tone: 'alerte', title: 'Série en danger', text: `Sans pesée ce soir, ${serie} repart de zéro.` };
  return null;
}
