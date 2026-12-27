import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { currentUser } from '@/lib/auth';
import { engineInput, loadBundle, revealedUntil, roundRecapFor, sideName } from '@/lib/battles';
import { ringDecor } from '@/lib/art';
import { ringFlame } from '@/lib/engine/flame';
import { resultLabel, showsKoScore, trendLabel } from '@/lib/engine/recap';
import { now } from '@/lib/time';

export const dynamic = 'force-dynamic';

const W = 1080, H = 1350;
const INK = '#140A22', CREME = '#FFF4E3', SOLEIL = '#FFD23D', LILAS = '#CDB8F0', VIOLET = '#2A1548';

// Le rendu d'image exige un fichier de police : Lilita One (licence OFL, voir public/fonts).
let font: Promise<Buffer> | null = null;
const lilita = () => (font ??= readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'fonts', 'lilita-one-latin-400.woff')));

// Le décor peint du ring, comme sur la page du bilan. En JPEG : le rendu d'image ne lit pas le WebP des combattants.
const decors = new Map<string, Promise<string>>();
const decor = (url: string) => {
  if (!decors.has(url)) decors.set(url, readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', url)).then((b) => `data:image/jpeg;base64,${b.toString('base64')}`));
  return decors.get(url)!;
};

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Image du bilan d'un round, à partager : PV, série et tendance en %, jamais de kilos. Réservée aux membres. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const user = await currentUser();
  if (!user) return new Response('Non connecté', { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Introuvable', { status: 404 });
  const bundle = await loadBundle(id);
  if (!bundle) return new Response('Introuvable', { status: 404 });
  if (!bundle.members.some((m) => m.userId === user.id)) return new Response('Interdit', { status: 403 });
  const r = roundRecapFor(bundle, user.id, Number(n), now());
  if (!r) return new Response('Introuvable', { status: 404 });

  const label = resultLabel(r);
  const long = label.text.length > 12;
  const until = revealedUntil(bundle.battle, now())!;
  const scene = await decor(ringDecor(ringFlame(engineInput(bundle), until < r.endDate ? until : r.endDate).level));
  const me = cut(sideName(bundle, r.mySide), 13), opp = cut(sideName(bundle, r.oppSide), 13);
  const stats: [string, string][] = [
    [`${r.weighIns}/${Math.max(r.days, r.weighIns)}`, 'pesées à l’heure'],
    [`×${r.combo}`, 'combo'],
    [trendLabel(r.lossPct), 'tendance']
  ];
  // Barre de vie du jeu : liseré crème, dégradé jaune, un cran tous les 25 PV.
  const bar = (hp: number, reverse: boolean) => (
    <div style={{ display: 'flex', position: 'relative', flexDirection: reverse ? 'row-reverse' : 'row', width: 420, height: 60, background: '#4A1230', border: `8px solid ${CREME}`, transform: `skewX(${reverse ? 14 : -14}deg)` }}>
      <div style={{ width: `${Math.max(0, Math.min(100, (hp / r.hpMax) * 100))}%`, height: '100%', background: hp <= 25 ? 'linear-gradient(180deg, #FFB08A, #F0562E 45%, #C93A1E)' : `linear-gradient(180deg, #FFF0A8, ${SOLEIL} 40%, #F0B020)` }} />
      {Array.from({ length: Math.ceil(r.hpMax / 25) - 1 }, (_, i) => (i + 1) * 25).map((x) => <div key={x} style={{ position: 'absolute', left: `${(x / r.hpMax) * 100}%`, top: 0, bottom: 0, width: 4, background: INK, opacity: 0.55 }} />)}
    </div>
  );
  /** Titre d'affiche : le mot et son ombre dure, un peu penchés. */
  const poster = (text: string, size: number, color: string, top: number, tilt: number) => (
    <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top, justifyContent: 'center', transform: `rotate(${tilt}deg)` }}>
      <div style={{ display: 'flex', fontSize: size, lineHeight: 1, color, whiteSpace: 'nowrap', textShadow: `5px 5px 0 ${INK}, -5px -5px 0 ${INK}, 5px -5px 0 ${INK}, -5px 5px 0 ${INK}, 12px 12px 0 ${VIOLET}, 18px 18px 0 ${INK}` }}>{text}</div>
    </div>
  );
  const camp = (name: string, hp: number, right: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: right ? 'flex-end' : 'flex-start', width: 460 }}>
      <span style={{ fontSize: 128, lineHeight: 1, color: SOLEIL }}>{hp}</span>
      <span style={{ fontSize: 56, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{name}</span>
    </div>
  );

  // Un round fini ne bouge plus : le téléphone garde l'image une heure, sans la retélécharger pour la partager.
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', background: '#1C0E33', fontFamily: 'Lilita One', color: CREME }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={scene} alt="" width={1248} height={832} style={{ position: 'absolute', left: -84, top: -50, width: 1248, height: 832 }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 782, background: 'linear-gradient(180deg, rgba(28,14,51,.72), rgba(28,14,51,.12) 45%, rgba(28,14,51,.55))' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 772, bottom: 0, background: 'linear-gradient(180deg, #3A1C66, #1C0E33)', borderTop: `12px solid ${INK}` }} />

        <div style={{ display: 'flex', marginTop: 60, padding: '12px 38px', background: '#D22B3A', border: `7px solid ${INK}`, boxShadow: `9px 9px 0 ${INK}`, fontSize: 44, letterSpacing: 2, transform: 'skewX(-12deg)' }}>BATTLE DU BIDE</div>
        <div style={{ display: 'flex', marginTop: 34, fontSize: 52, textShadow: `0 4px 0 ${INK}, 4px 0 0 ${INK}, -4px 0 0 ${INK}, 0 -4px 0 ${INK}` }}>{cut(bundle.battle.name, 30)}</div>
        {poster(`ROUND ${r.round}`, 170, CREME, 300, -3)}
        {poster(label.text, long ? 108 : 200, label.color, long ? 560 : 520, -4)}

        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 56, right: 56, top: 812, gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {bar(r.hp.me, false)}
            {showsKoScore(r) ? (
              // Score aux K.O. du round (le duel reprend barres pleines le lendemain d'un K.O.)
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: SOLEIL, lineHeight: 1 }}>
                <span style={{ fontSize: 30, color: LILAS }}>K.O.</span>
                <span style={{ fontSize: 46, marginTop: 4 }}>{r.kos.me} – {r.kos.opp}</span>
              </div>
            ) : <div style={{ display: 'flex', fontSize: 56, color: LILAS }}>VS</div>}
            {bar(r.hp.opp, true)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>{camp(me, r.hp.me, false)}{camp(opp, r.hp.opp, true)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, padding: '18px 10px 20px', background: CREME, border: `7px solid ${INK}`, borderRadius: 34, boxShadow: `0 9px 0 ${INK}`, color: INK }}>
            {stats.map(([v, k]) => (
              <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 310 }}>
                <span style={{ fontSize: 64, lineHeight: 1 }}>{v}</span>
                <span style={{ fontSize: 31, marginTop: 6 }}>{k}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', bottom: 22, fontSize: 42, color: SOLEIL }}>Que le meilleur perde !</div>
      </div>
    ),
    { width: W, height: H, fonts: [{ name: 'Lilita One', data: await lilita(), weight: 400, style: 'normal' }], headers: { 'cache-control': r.result === 'pending' ? 'private, no-store' : 'private, max-age=3600' } }
  );
}
