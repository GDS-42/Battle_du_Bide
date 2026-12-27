'use server';
import { revalidatePath } from 'next/cache';
import { requireFighter } from '@/lib/auth';
import { isAge, isDay } from '@/lib/boost';
import { saveBoost } from '@/lib/boost-log';

/** Âge et journées : tout est facultatif, une réponse vide ou inconnue ne donne simplement pas de bonus. */
export async function updateBoost(form: FormData): Promise<void> {
  const user = await requireFighter('/profil');
  const age = form.get('age'), day = form.get('day');
  await saveBoost(user.id, { age: isAge(age) ? age : null, day: isDay(day) ? day : null });
  revalidatePath('/', 'layout');
}
