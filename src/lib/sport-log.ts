import 'server-only';
import { and, eq, gte, inArray } from 'drizzle-orm';
import { db } from './db';
import { feed, sports, type Sport, type User } from './db/schema';
import { afterBell, displayName, sportEvening, userBattles } from './battles';
import { SPORTS, type SportKind } from './sport';
import { localDate, now } from './time';
import { liveBattles } from './weighin';

export interface SportToday {
  /** Séance déclarée aujourd'hui, ou null. */
  row: Sport | null;
  /** Elle peut encore être retirée : aucun combat ne l'a déjà jouée. */
  canCancel: boolean;
  /** Une séance déclarée maintenant (ou celle du jour) frappe ce soir, demain, ou nulle part (pas de battle en cours). */
  counts: 'soir' | 'demain' | null;
}

/**
 * Où en est le joueur aujourd'hui côté sport. On regarde toutes ses battles, même celle qui vient de se terminer : une
 * séance jouée au tout dernier combat est acquise, elle aussi. `only` : le ring affiché, pour n'annoncer que son combat.
 */
export async function sportToday(user: Pick<User, 'id' | 'timezone'>, at: Date, only?: string): Promise<SportToday> {
  const today = localDate(at, user.timezone);
  const [all, [row]] = await Promise.all([
    userBattles(user.id),
    db.select().from(sports).where(and(eq(sports.userId, user.id), eq(sports.date, today))).limit(1)
  ]);
  const when = row?.createdAt ?? at;
  const evenings = all.flatMap((b) => { const d = sportEvening(b, { date: today, createdAt: when }); return d ? [{ b, d }] : []; });
  const shown = evenings.filter((e) => !only || e.b.id === only);
  return {
    row: row ?? null,
    canCancel: !!row && !evenings.some((e) => afterBell(e.b, e.d, at)),
    counts: shown.some((e) => e.d === today) ? 'soir' : shown.length ? 'demain' : null
  };
}

/** Déclare la séance du jour : une seule par jour, la première compte. */
export async function recordSport(user: User, kind: SportKind): Promise<void> {
  const at = now();
  const [row] = await db.insert(sports).values({ userId: user.id, date: localDate(at, user.timezone), kind, createdAt: at }).onConflictDoNothing().returning();
  if (!row) return;
  const live = await liveBattles(user.id);
  if (live.length) await db.insert(feed).values(live.map((b) => ({ battleId: b.id, userId: user.id, kind: 'sport' as const, text: `${displayName(user)} a fait du sport : ${SPORTS[kind].text}.`, createdAt: at })));
}

/** Retire la séance du jour (erreur de saisie), tant qu'aucun combat ne l'a jouée. Les rivaux n'en voient plus trace. */
export async function removeSport(user: User): Promise<void> {
  const at = now();
  const { row, canCancel } = await sportToday(user, at);
  if (!row || !canCancel) return;
  const live = await liveBattles(user.id);
  await db.delete(sports).where(and(eq(sports.userId, user.id), eq(sports.date, row.date)));
  if (live.length) await db.delete(feed).where(and(eq(feed.userId, user.id), eq(feed.kind, 'sport'), inArray(feed.battleId, live.map((b) => b.id)), gte(feed.createdAt, row.createdAt)));
}
