'use server';
import { revalidatePath } from 'next/cache';
import { requireFighter } from '@/lib/auth';
import { isSportKind } from '@/lib/sport';
import { recordSport, removeSport } from '@/lib/sport-log';

export async function logSport(form: FormData): Promise<void> {
  const user = await requireFighter('/pesee');
  const kind = form.get('kind');
  if (isSportKind(kind)) await recordSport(user, kind);
  revalidatePath('/', 'layout');
}

export async function cancelSport(): Promise<void> {
  const user = await requireFighter('/pesee');
  await removeSport(user);
  revalidatePath('/', 'layout');
}
