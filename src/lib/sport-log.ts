import 'server-only';
import { and, eq, gte, inArray } from 'drizzle-orm';
import { db } from './db';
import { feed, sports, type Battle, type Sport, type User } from './db/schema';
import { afterBell, displayName, endDateOf } from './battles';
import { SPORTS, type SportKind } from './sport';
import { addDays, localDate, now, zonedInstant } from './time';
import { liveBattles } from './weighin';

export interface SportToday {
  /** Séance déclarée aujourd'hui, ou null. */
  row: Sport | null;
  /** Elle peut encore être retirée : aucun combat ne l'a déjà jouée. */
  canCancel: boolean;
  /** Une séance déclarée maintenant (ou celle du jour) frappe ce soir, demain, ou nulle part (pas de battle en cours). */
  counts: 'soir' | 'demain' | null;
}

/** Un combat a-t-il été joué entre la déclaration et maintenant ? La séance est alors dans un combat révélé. */
function played(row: Sport, live: Battle[], at: Date): boolean {
  return live.some((b) => [row.date, addDays(row.date, 1)].some((d) => {
    const bell = zonedInstant(d, b.fightTime, b.timezone);
    return d >= b.startDate && d <= endDateOf(b) && row.createdAt < bell && at >= bell;
  }));
}

/** Où en est le joueur aujourd'hui côté sport. `live` : ses battles en cours, si l'appelant les a déjà. */
export async function sportToday(user: Pick<User, 'id' | 'timezone'>, at: Date, live?: Battle[]): Promise<SportToday> {
  live ??= await liveBattles(user.id);
  const today = localDate(at, user.timezone);
  const [row] = await db.select().from(sports).where(and(eq(sports.userId, user.id), eq(sports.date, today))).limit(1);
  const when = row?.createdAt ?? at;
  const on = (d: string) => live.filter((b) => d >= b.startDate && d <= endDateOf(b));
  const counts = on(today).some((b) => !afterBell(b, today, when)) ? 'soir' : on(addDays(today, 1)).length ? 'demain' : null;
  return { row: row ?? null, canCancel: !!row && !played(row, live, at), counts };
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
  const live = await liveBattles(user.id);
  const { row, canCancel } = await sportToday(user, at, live);
  if (!row || !canCancel) return;
  await db.delete(sports).where(and(eq(sports.userId, user.id), eq(sports.date, row.date)));
  if (live.length) await db.delete(feed).where(and(eq(feed.userId, user.id), eq(feed.kind, 'sport'), inArray(feed.battleId, live.map((b) => b.id)), gte(feed.createdAt, row.createdAt)));
}
