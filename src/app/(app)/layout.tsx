import { and, eq } from 'drizzle-orm';
import { BottomNav } from '@/components/BottomNav';
import { PushPrompt } from '@/components/PushPrompt';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { weighIns } from '@/lib/db/schema';
import { vapidPublicKey } from '@/lib/push';
import { localDate, now } from '@/lib/time';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Pastille « pesée à faire » de la barre du bas. Une pesée enregistrée rafraîchit ce cadre (voir actions/weigh.ts).
  const user = await currentUser();
  const [done] = user ? await db.select({ id: weighIns.id }).from(weighIns).where(and(eq(weighIns.userId, user.id), eq(weighIns.date, localDate(now(), user.timezone)))).limit(1) : [];
  return (
    <div className="mx-auto min-h-dvh max-w-[520px] pb-[104px]">
      {children}
      <PushPrompt vapidKey={vapidPublicKey()} />
      <BottomNav todo={!!user?.onboarded && !done} />
    </div>
  );
}
