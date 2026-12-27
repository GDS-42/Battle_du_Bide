import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { boostPct, type BoostAnswers } from './boost';
import { db } from './db';
import { boosts, type Boost } from './db/schema';
import { now } from './time';

/** Dernières réponses du joueur ; null s'il n'a jamais ouvert le coup de pouce. */
export async function lastBoost(userId: string): Promise<Boost | null> {
  const [row] = await db.select().from(boosts).where(eq(boosts.userId, userId)).orderBy(desc(boosts.createdAt)).limit(1);
  return row ?? null;
}

/** Enregistre les réponses. Toujours une nouvelle ligne : les combats déjà joués gardent le coup de pouce de leur soir. */
export async function saveBoost(userId: string, a: BoostAnswers): Promise<void> {
  const prev = await lastBoost(userId);
  if (prev && prev.age === a.age && prev.day === a.day) return;
  await db.insert(boosts).values({ userId, createdAt: now(), age: a.age, day: a.day, pct: boostPct(a) }).onConflictDoNothing();
}
