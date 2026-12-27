import type { Metadata } from 'next';
import Link from 'next/link';
import type { StickerName } from '@/lib/art';
import { GOLD_STREAK } from '@/lib/engine/badges';
import { BOSS_NAME, RULES } from '@/lib/engine/rules';
import { bossFighter } from '@/lib/battles';
import { SPORT_MIN_MINUTES } from '@/lib/sport';
import { PRESETS } from '@/lib/fighter/presets';
import type { BdKey, FighterRender } from '@/lib/fighter/types';
import { fighterStyle } from '@/lib/look';
import { FaceOff } from '@/components/FaceOff';
import { Fighter } from '@/components/Fighter';
import { Portrait } from '@/components/Portrait';
import { Burst, HpBar, Icon, RingScene, Sticker, TopBar } from '@/components/ui';

export const metadata: Metadata = { title: 'Comment ça marche ?' };

// Les chiffres viennent du barème du moteur : la page reste juste si on le recalibre.
const pv = (n: number) => `${n.toLocaleString('fr-FR')}\u00a0PV`;
const CROCHET_PER_TENTH = RULES.CROCHET_PER_PCT / 10;
const YOYO_G = 300;
const TREND_MOVE_G = Math.round(YOYO_G * RULES.ALPHA);

/** Le sommaire : chaque chapitre, sa vignette et son ancre. `#jours-off` et `#imc` sont aussi ouverts depuis le jeu. */
const CHAPITRES: { id: string; art: StickerName; label: string }[] = [
  { id: 'quand-se-peser', art: 'reveil', label: 'Se peser' }, { id: 'echauffement', art: 'sifflet', label: 'Échauffement' }, { id: 'coups', art: 'crochet', label: 'Tes coups' },
  { id: 'jours-off', art: 'hamac', label: 'Jours off' }, { id: 'tendance', art: 'metronome', label: 'Tendance' }, { id: 'combat', art: 'cloche', label: 'Le combat' },
  { id: 'fin', art: 'ceinture', label: 'La fin' }, { id: 'badges', art: 'or', label: 'Badges' }, { id: 'astuces', art: 'cadenas', label: 'Astuces' }
];

/** Mode d'emploi public : se lit sans compte, avant même de rejoindre une battle. */
export default async function AidePage() {
  // Trois phrases dépendent du dessin des combattants : masqués et dessinés (look « BD »), ou tracés par le code.
  const style = await fighterStyle(), bd = style === 'bd';
  const cast = (who: BdKey, spritePose = 'garde', pose: FighterRender['pose'] = 'guard'): FighterRender => {
    const p = PRESETS.find((x) => x.key === who)!;
    return { ...p.cfg, k: p.k, pose, ...(bd ? { sprite: { who, color: null }, spritePose } : {}) };
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <TopBar back="/battles" kicker="MODE D'EMPLOI" title="Comment ça marche ?" />

      <div className="flex flex-col gap-12 px-4 pb-[calc(env(safe-area-inset-bottom)+32px)] pt-5">
        {/* 1. En bref : la journée, la semaine et la battle, en une planche de BD. */}
        <section className="flex flex-col gap-4" aria-labelledby="en-bref">
          <h2 id="en-bref" className="font-display text-[29px] leading-[1.1]">Tes kilos en moins deviennent des <span className="text-soleil">coups contre tes potes.</span></h2>
          <ol className="grid grid-cols-2 gap-2">
            <Case k="Le matin" scene={
              <RingScene place="vestiaire" height={150}>
                <div className="absolute -bottom-1 left-1/2 -ml-[70px]" aria-hidden><Fighter cfg={{ ...cast('bulldozer'), w: 100 }} /></div>
                <Sticker name="reveil" size={52} className="absolute right-1.5 top-1.5 rotate-6" />
              </RingScene>
            }>Tu te pèses : ça charge ton coup du jour.</Case>
            <Case k="La journée" scene={
              <div className="relative h-[150px] overflow-hidden bg-cyan bg-[radial-gradient(rgba(20,10,34,.2)_1.4px,transparent_1.8px)] bg-[size:8px_8px]">
                <div className="absolute -bottom-1 left-1/2 -ml-[62px]" aria-hidden><Fighter cfg={{ ...cast('fusee', 'elan', 'punch'), w: 102 }} /></div>
                <Sticker name="muscu" size={52} className="absolute right-1.5 top-1.5 rotate-6" />
              </div>
            }>Du sport ? Un uppercut en plus. Et tu chambres.</Case>
            <Case k="Le soir" wide scene={
              <RingScene flame={3} height={186}>
                <div className="absolute bottom-1 left-[max(4px,50%-160px)]" aria-hidden><Fighter cfg={{ ...cast('bulldozer', 'jab', 'punch'), w: 122 }} /></div>
                <div className="absolute bottom-1 right-[max(4px,50%-160px)]" aria-hidden><Fighter cfg={{ ...cast('tornado', 'touche', 'hurt'), w: 122, flip: true }} /></div>
                <div className="absolute left-1/2 top-2 -translate-x-1/2 scale-[.86]" aria-hidden><Burst text="PAF !" /></div>
              </RingScene>
            }>À l'heure du combat (21&nbsp;h, sauf si le créateur de la battle a choisi une autre heure), les combattants s'affrontent.</Case>
            <Case k="Chaque semaine" scene={<Aplat className="bg-magenta"><Sticker name="cloche" size={88} /></Aplat>}>
              Un round de 7 jours, à partir du jour de départ choisi par l'organisateur.
            </Case>
            <Case k="À la fin" scene={<Aplat className="bg-orange"><Sticker name="ceinture" size={100} /></Aplat>}>
              Celui qui a gagné le plus de rounds remporte la ceinture.
            </Case>
          </ol>
        </section>

        <nav aria-label="Sommaire" className="grid grid-cols-3 gap-2">
          {CHAPITRES.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="card-line flex min-w-0 flex-col items-center gap-0.5 px-1 py-2 text-center text-[13px] font-bold max-[359px]:text-[12px] max-[359px]:tracking-tight">
              <Sticker name={c.art} size={42} />{c.label}
            </a>
          ))}
        </nav>

        {/* 2. Quand se peser ? (le point clé) */}
        <section id="quand-se-peser" className="affiche flex scroll-mt-24 flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            <Sticker name="reveil" size={84} className="-ml-2 -mt-6 -rotate-6" />
            <div>
              <div className="text-[12px] font-bold uppercase tracking-[.12em]">Le plus important</div>
              <h2 className="font-display text-[29px] leading-none">Quand se peser&nbsp;?</h2>
            </div>
          </div>
          <p className="font-sans text-[21px] font-black italic leading-snug">
            Une fois par jour, le matin, avant l'heure du combat.
          </p>
          <ul className="flex flex-col gap-2 text-[15px] leading-snug">
            <Bullet dark>Au réveil, après être passé aux toilettes, avant le petit-déj.</Bullet>
            <Bullet dark>Toujours la même balance, dans les mêmes conditions.</Bullet>
            <Bullet dark>Seule la première pesée du jour compte. Une faute de frappe&nbsp;? Tu as 10 minutes pour corriger.</Bullet>
            <Bullet dark>Une seule pesée suffit pour toutes tes battles.</Bullet>
          </ul>
          <div className="border-t-2 border-encre/20 pt-3 text-[15px] leading-snug">
            <b>Trop tard&nbsp;?</b> Une pesée après l'heure du combat ne change pas le combat déjà joué, mais elle sauve ta série
            et met ta tendance à jour. Ton crochet attendra ta prochaine pesée à l'heure.
          </div>
          <p className="text-[15px] leading-snug">
            <b>Un jour sans balance&nbsp;?</b> Aucun souci&nbsp;: c'est un <a href="#jours-off" className="font-bold underline">jour off</a>.
          </p>
          <p className="flex gap-2 border-t-2 border-encre/20 pt-3 text-[14px] leading-snug">
            <Icon name="bell" size={20} className="shrink-0" />
            <span>
              Un rappel t'arrive à ton heure de pesée si tu ne t'es pas encore pesé (tu la règles dans ton <b>Profil</b>).
              Tu es aussi prévenu dès que ton adversaire du round s'est pesé, et une alerte tombe une heure
              avant le combat si ta série est vraiment en jeu (jamais pour un premier jour off). Un compte à rebours t'indique partout le temps qu'il reste.
            </span>
          </p>
        </section>

        {/* 3. L'échauffement */}
        <Chapitre id="echauffement" art="sifflet" title="L'échauffement">
          <p>
            L'organisateur choisit la date du premier combat&nbsp;: ce soir, demain ou plus tard. D'ici là, pas encore de combat.
            Pèse-toi quelques matins&nbsp;: la moyenne de tes 3 dernières pesées devient ton <b className="text-soleil">poids de départ</b>.
            Si la battle démarre le jour même, c'est ta première pesée qui compte.
          </p>
          <p>
            Pas de combat sans adversaire&nbsp;: tant que personne n'a relevé le défi, le premier combat est reporté au soir suivant.
            Et les inscriptions ferment au premier combat.
          </p>
          <p className="text-[14px] text-lilas">
            {bd ? 'Profites-en pour choisir ton combattant masqué et sa couleur, et inviter tes potes.' : 'Profites-en pour créer ton combattant et inviter tes potes.'}
          </p>
        </Chapitre>

        {/* 4. Tes coups */}
        <Chapitre id="coups" art="crochet" title="Tes coups">
          <div className="card flex flex-col divide-y-2 divide-prune/60 px-3.5">
            <Move art="jab" k="JAB" dmg={`${RULES.JAB[0]} à ${pv(RULES.JAB[2])}`}>
              Tu t'es pesé avant le combat, ou tu es en jour off&nbsp;: {pv(RULES.JAB[0])}. Puis {pv(RULES.JAB[1])} dès {RULES.COMBO_TIER_1} jours de série,
              et {pv(RULES.JAB[2])} dès {RULES.COMBO_TIER_2} jours.
            </Move>
            <Move art="crochet" k="CROCHET" dmg="sans plafond">
              Ta tendance passe sous ton plus bas du round&nbsp;? Crochet&nbsp;! Plus tu descends, plus ça cogne
              ({pv(CROCHET_PER_TENTH)} par 0,1&nbsp;% de baisse, sans plafond).
            </Move>
            <Move art="uppercut" k="UPPERCUT" dmg={`+${pv(RULES.SPORT_DAMAGE)}`}>
              Tu as fait du sport aujourd'hui (au moins {SPORT_MIN_MINUTES} minutes)&nbsp;? Déclare-le en deux gestes&nbsp;: +{pv(RULES.SPORT_DAMAGE)}, même sans pesée.
              Une séance par jour. Déclarée après le combat, elle compte pour celui du lendemain.
            </Move>
            <Move art="eclair" k="SUPER" dmg={`+${pv(RULES.SUPER_DAMAGE)}`}>
              Chaque jour de pesée ajoute un cran à ta jauge. À {RULES.SUPER_MAX} crans, choisis ton soir&nbsp;: déclenche ton super avant
              l'heure du combat, pèse-toi ce jour-là, et c'est +{pv(RULES.SUPER_DAMAGE)}. La jauge se garde d'une semaine à l'autre.
            </Move>
          </div>
          <ul className="flex flex-col gap-2 text-[14px] text-lilas">
            <Bullet>Ta tendance stagne ou remonte&nbsp;? Aucune sanction&nbsp;: ton jab part quand même, seul le crochet est bloqué.</Bullet>
            <Bullet>Tout est compté en % de ton poids de départ&nbsp;: petit ou grand gabarit, à effort égal, on frappe aussi fort.</Bullet>
          </ul>
          <div className="card-line flex flex-col gap-2 px-4 py-3.5">
            <h3 className="font-display text-[19px] leading-tight">Le coup de pouce</h3>
            <p>
              Assis toute la journée, ou quelques années de plus au compteur&nbsp;? À effort égal, le poids descend un peu moins vite.
              Deux questions facultatives, dans ton <b>Profil</b>, renforcent tes crochets&nbsp;:
            </p>
            <ul className="flex flex-col gap-1.5">
              <Bullet>journées plutôt assises <b className="text-soleil">+{RULES.BOOST_DAY.assis}&nbsp;%</b>, souvent debout <b className="text-soleil">+{RULES.BOOST_DAY.debout}&nbsp;%</b>&nbsp;;</Bullet>
              <Bullet>40 à 59 ans <b className="text-soleil">+{RULES.BOOST_AGE.de40a59}&nbsp;%</b>, 60 ans et plus <b className="text-soleil">+{RULES.BOOST_AGE.plus60}&nbsp;%</b>.</Bullet>
            </ul>
            <p className="text-[14px] text-lilas">
              Les deux s'ajoutent. Tes rivaux voient le total, jamais tes réponses. Un changement compte dès le prochain combat,
              et ne touche pas ceux déjà joués.
            </p>
          </div>
        </Chapitre>

        {/* 5. Les jours sans pesée, la série et les gardes. */}
        <Chapitre id="jours-off" art="hamac" title="Jours off, série et gardes">
          <p>
            <b className="text-soleil">Un jour sans balance&nbsp;?</b> Aucun souci&nbsp;: jusqu'à {RULES.OFF_MAX} jours d'affilée, tu es en <b>jour off</b>. Ton jab part tout seul,
            ta série attend, et ta tendance rattrape les jours sautés à ta prochaine pesée.
          </p>
          <JoursOff />
          <div className="card px-3.5">
            <Move art="bouclier" k="GARDE" dmg={`${RULES.GARDE_MAX} max`}>
              Tous les {RULES.GARDE_EVERY} jours de série, tu gagnes une garde ({RULES.GARDE_MAX} au maximum). Après {RULES.OFF_MAX} jours off,
              elle s'active toute seule&nbsp;: ta série est sauvée, mais ton jab ne part plus.
            </Move>
          </div>
          <ul className="flex flex-col gap-2 text-[14px] text-lilas">
            <Bullet>La série (ton «&nbsp;combo&nbsp;»), c'est le nombre de jours de pesée d'affilée. Les jours off la mettent en pause.</Bullet>
            <Bullet>Plus de {RULES.OFF_MAX} jours sans pesée et plus de garde&nbsp;: ton jab s'arrête, et ta série repart de zéro.</Bullet>
          </ul>
        </Chapitre>

        {/* 6. La tendance */}
        <Chapitre id="tendance" art="metronome" title="La tendance, pas le chiffre du jour">
          <p>
            La balance fait du yo-yo&nbsp;: eau, sel, repas de la veille… L'app lisse tes pesées en une <b className="text-soleil">tendance</b>,
            et c'est elle qui compte.
          </p>
          <Yoyo />
          <p>
            +{YOYO_G}&nbsp;g sur la balance un matin&nbsp;? Ta tendance ne bouge que d'environ {TREND_MOVE_G}&nbsp;g. Pas de quoi stresser.
          </p>
          <p>
            Ta <b className="text-soleil">courbe</b> (tes pesées et ta tendance, en kilos) t'attend sur le ring, après chaque pesée et dans ton Profil.
            Elle démarre dès ta première pesée, même pendant l'échauffement, et tu es le seul à la voir. Glisse le doigt dessus pour lire un jour&nbsp;; l'étoile marque ton plus bas, les losanges
            bleus tes séances de sport. Dans ton Profil, elle te dit aussi ton rythme et le détail semaine par semaine.
          </p>
          <p id="imc" className="scroll-mt-24">
            Avec elle, ton <b className="text-soleil">IMC</b> (ton poids divisé par le carré de ta taille) et ton{' '}
            <b className="text-soleil">prochain palier</b>, converti en kilos&nbsp;: 35, 30, 27, 25, puis 23. En franchir un, c'est une
            «&nbsp;Transformation&nbsp;!&nbsp;». À 23, plus de palier&nbsp;: l'objectif devient de tenir.
          </p>
          <div className="flex flex-col gap-2 border-t-2 border-prune pt-3 text-[14px] text-lilas">
            <p>L'IMC est un repère, pas un diagnostic&nbsp;: il ne distingue pas le muscle de la graisse. Tu es le seul à voir le tien.</p>
            <p>
              Un chiffre vraiment bizarre (plus de {Math.round(RULES.ANOMALY * 100)}&nbsp;% d'écart d'un coup) est mis de côté
              jusqu'à ce que ta pesée suivante le confirme.
            </p>
          </div>
        </Chapitre>

        {/* 7. Le combat du soir et les rounds : une respiration en grand, avec les barres de vie du vrai ring. */}
        <section id="combat" className="flex scroll-mt-[68px] flex-col gap-4 text-[15px] leading-snug">
          <RingScene height={272} flame={3} voile className="-mx-4 border-y-[5px] border-encre">
            <FaceOff a={[cast('fusee')]} b={[cast('tornado')]} w={138} bottom={6} inset={16} />
            <div className="absolute inset-x-4 top-3 grid grid-cols-2 gap-3">
              <HpBar max={RULES.HP} hp={108} ghost={14} label="Exemple : 108 PV" /><HpBar reverse max={RULES.HP} hp={72} ghost={20} label="Exemple : 72 PV" />
            </div>
            <h2 className="stroke-text absolute inset-x-0 top-[48px] text-center font-display text-[31px] leading-none text-soleil">Le combat du soir</h2>
          </RingScene>
          <ul className="flex flex-col gap-2.5">
            <Bullet>Dans la journée, tu vois qui s'est pesé, mais les résultats restent secrets jusqu'au combat.</Bullet>
            <Bullet>À l'heure du combat, les coups du jour sont échangés. Chaque combat se revoit en replay.</Bullet>
            <Bullet>Au début de chaque round (tous les 7 jours), chaque camp repart avec {pv(RULES.HP)}.</Bullet>
            <Bullet>
              Tombé à 0&nbsp;PV&nbsp;? <b className="text-soleil">K.O.</b>&nbsp;: un point pour l'adversaire. Dès le lendemain soir, vous repartez tous les deux
              avec {pv(RULES.HP)} et le combat reprend.
            </Bullet>
            <Bullet>
              Au 7ᵉ soir, le round va à celui qui a marqué le plus de K.O. Sinon, à celui qui a le plus de PV (à égalité&nbsp;: celui qui s'est pesé le
              plus de jours).
            </Bullet>
            <Bullet>À la fin de chaque round, ton bilan t'attend, avec une image à partager (touche un round sur le ring).</Bullet>
          </ul>
          <Aparte art="flamme">
            <b className="font-display text-[17px] font-normal text-soleil">Flamme du ring</b><br />
            Elle grandit chaque jour où tous les joueurs se pèsent. À {RULES.FLAME_TIERS[0]},{' '}
            {RULES.FLAME_TIERS[1]} et {RULES.FLAME_TIERS[2]} jours d'affilée, le décor du ring s'embellit, et un décor gagné reste acquis.
            Un jour off la met en pause&nbsp;; au-delà de {RULES.OFF_MAX} jours d'absence, le compteur repart de zéro.
          </Aparte>
          <h3 className="titre mt-2">Les formats</h3>
          <div className="card flex flex-col divide-y-2 divide-prune/60 px-3.5">
            <Format art="gants" k="Duel">Un contre un, chaque soir.</Format>
            <Format art="coupe" k="Tournoi">De 3 à 8 joueurs, un adversaire différent chaque semaine.</Format>
            <Format art="masque" k="Équipes de 2">
              Une barre de vie commune. Vos dégâts, c'est la moyenne des deux, +{pv(RULES.TEAM_BONUS)} si personne ne manque à l'appel (pesé, ou en jour off).
            </Format>
          </div>
          <div className="flex items-start gap-3">
            <Portrait cfg={bossFighter({}, style)} size={64} expr="rire" />
            <p className="text-[14px] text-lilas">
              Nombre impair de camps&nbsp;? Chaque semaine, l'un d'eux affronte «&nbsp;{BOSS_NAME}&nbsp;», le boss de l'app. Il frappe comme la moyenne
              des autres combattants du soir (au moins {pv(RULES.BOSS_MIN)})&nbsp;: pour le battre, il faut faire mieux que tes rivaux.
            </p>
          </div>
        </section>

        {/* 8. Fin de la battle */}
        <Chapitre id="fin" art="ceinture" title="Fin de la battle">
          <ul className="flex flex-col gap-2.5">
            <Bullet>Une battle dure 4, 8 ou 12 semaines.</Bullet>
            <Bullet>
              Le champion, c'est celui qui a gagné le plus de rounds (à égalité&nbsp;: le plus de dégâts infligés). Il remporte <b className="text-soleil">la ceinture</b>.
            </Bullet>
            <Bullet>
              L'enjeu se choisit à la création&nbsp;: un gage, une cagnotte ou juste pour l'honneur. L'app ne touche jamais l'argent&nbsp;:
              elle calcule seulement qui doit quoi à qui.
            </Bullet>
            <Bullet>Après la battle, le champion défend sa ceinture&nbsp;: il la garde tant qu'il continue de se peser et que sa tendance reste stable.</Bullet>
            <Bullet>Envie d'en découdre&nbsp;? La revanche se lance en un clic, avec les mêmes joueurs.</Bullet>
          </ul>
        </Chapitre>

        {/* 9. Badges et récompenses */}
        <Chapitre id="badges" art="or" title="Badges et récompenses">
          <div className="card-line flex justify-between px-3 py-2.5" aria-hidden>
            {(['etoiles', 'marches', 'fusee', 'lauriers', 'coupe'] as const).map((n) => <Sticker key={n} name={n} size={52} className="max-[359px]:size-11" />)}
          </div>
          <ul className="flex flex-col gap-2.5">
            <Bullet>Des <b className="text-soleil">badges</b> saluent ta régularité, ta progression, ton sport et tes combats. Tu les retrouves dans ton Profil.</Bullet>
            <Bullet>
              <b className="text-soleil">Gants dorés</b>&nbsp;: à {GOLD_STREAK} jours de série,{' '}
              {bd ? 'ton combattant porte une paire de gants dorés à la taille, et la garde tant que ta série tient.' : 'tes gants deviennent dorés, et le restent tant que ta série tient.'}
            </Bullet>
            <Bullet>
              <b className="text-soleil">Ceinture de champion</b>&nbsp;: le vainqueur d'une battle la porte à la taille, visible de tous ses rivaux, tant qu'il la défend.
            </Bullet>
            <Bullet>À la fin de chaque round, ton bilan affiche tes exploits de la semaine.</Bullet>
          </ul>
        </Chapitre>

        {/* 10. Vie privée et astuces */}
        <Chapitre id="astuces" art="cadenas" title="Vie privée et astuces">
          <div className="card flex flex-col divide-y-2 divide-prune/60 px-3.5">
            <Format art="masque" k="Mode pudique">
              Activé par défaut&nbsp;: les autres voient des %, des PV et {bd ? 'ton combattant masqué' : 'ta silhouette'}, jamais tes kilos.
            </Format>
            <Format art="fusee" k="Installe l'app">
              Ajoute-la à ton écran d'accueil, puis active les notifications dans ton Profil. iPhone&nbsp;: dans Safari,
              Partager → «&nbsp;Sur l'écran d'accueil&nbsp;». Android&nbsp;: menu du navigateur → «&nbsp;Installer l'application&nbsp;».
            </Format>
            <Format art="micro" k="Chambre tes rivaux">
              Dans le fil du ring. Un pote pas encore pesé&nbsp;? Envoie-lui un coup de coude (une fois par jour).
              On chambre le joueur, jamais son corps.
            </Format>
          </div>
        </Chapitre>

        <div className="flex flex-col gap-4">
          <Link href="/battles" className="btn btn-soleil w-full text-[24px]">C'EST PARTI</Link>
          <Link href="/aide/ressorts" className="text-center text-[14px] leading-snug text-lilas underline">
            Pourquoi ça marche&nbsp;? Les ressorts psychologiques sur lesquels le jeu est construit, en bref
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Une case de la planche : le dessin, son cartouche jaune, et le texte dessous sur papier crème. */
function Case({ k, scene, wide, children }: { k: string; scene: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  return (
    <li className={`relative flex min-w-0 flex-col overflow-hidden rounded-lg border-[3px] border-encre bg-creme text-encre shadow-[0_4px_0_#140A22] ${wide ? 'col-span-2' : ''}`}>
      <div className="border-b-[3px] border-encre">{scene}</div>
      <h3 className="absolute left-0 top-0 rounded-br-lg border-b-[3px] border-r-[3px] border-encre bg-soleil px-2 py-0.5 font-display text-[15px] leading-tight">{k}</h3>
      <p className="px-2.5 py-2 text-[14px] leading-snug">{children}</p>
    </li>
  );
}

function Aplat({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={`grid h-[112px] place-items-center bg-[radial-gradient(rgba(20,10,34,.22)_1.4px,transparent_1.8px)] bg-[size:8px_8px] pt-5 ${className}`}>{children}</div>;
}

/** Un chapitre : sa vignette penchée, son titre, et le texte à même la page. */
function Chapitre({ id, art, title, children }: { id: string; art: StickerName; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4 text-[15px] leading-snug">
      <div className="flex items-center gap-3">
        <Sticker name={art} size={68} className="-ml-1 -rotate-6" />
        <h2 className="min-w-0 text-balance font-display text-[27px] leading-[1.05]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Move({ art, k, dmg, children }: { art: StickerName; k: string; dmg: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <Sticker name={art} size={50} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[19px] leading-tight text-soleil">{k}</h3>
          <span className="shrink-0 font-sans text-[17px] font-black italic leading-none">{dmg}</span>
        </div>
        <p className="mt-0.5">{children}</p>
      </div>
    </div>
  );
}

function Format({ art, k, children }: { art: StickerName; k: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <Sticker name={art} size={46} />
      <div className="min-w-0">
        <h3 className="font-display text-[18px] leading-tight text-soleil">{k}</h3>
        <p className="mt-0.5 text-[14px]">{children}</p>
      </div>
    </div>
  );
}

function Aparte({ art, children }: { art: StickerName; children: React.ReactNode }) {
  return (
    <div className="card-line flex items-start gap-3 p-3">
      <Sticker name={art} size={52} />
      <p className="min-w-0">{children}</p>
    </div>
  );
}

/** Une semaine avec deux jours off : la série s'arrête de monter, puis repart où elle en était. */
function JoursOff() {
  const days: [string, number | null][] = [['lun.', 5], ['mar.', 6], ['mer.', null], ['jeu.', null], ['ven.', 7]];
  return (
    <figure className="flex flex-col gap-2" role="img" aria-label="Exemple : série de 6 mardi, jours off mercredi et jeudi, série de 7 vendredi.">
      <div className="grid grid-cols-5 gap-1.5" aria-hidden>
        {days.map(([d, n]) => (
          <div key={d} className={`flex flex-col items-center rounded-xl border-[3px] border-encre py-1.5 ${n ? 'bg-soleil text-encre' : 'border-dashed border-prune bg-encre/60 text-lilas'}`}>
            <span className="text-[12px] font-bold">{d}</span>
            <span className="font-sans text-[22px] font-black italic leading-none">{n ? `×${n}` : 'off'}</span>
            <span className="mt-0.5 text-[12px]">{n ? 'pesé' : 'pause'}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Le yo-yo de la balance et la tendance qui le traverse : un matin à +300 g n'y fait presque rien. */
function Yoyo() {
  const dots = [[14, 34], [44, 22], [74, 44], [104, 33], [134, 56], [164, 47], [194, 18], [224, 66], [254, 58], [284, 78], [312, 68]];
  return (
    <figure className="card p-3" role="img" aria-label="Schéma : les pesées montent et descendent, la tendance baisse doucement. Un matin à +300 g la fait à peine bouger.">
      <svg viewBox="0 0 326 96" className="block w-full" aria-hidden>
        <path d="M8 28 C 50 30 90 36 134 43 S 176 48 200 46 S 262 58 318 70" fill="none" stroke="#FFD23D" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M194 25 V40" stroke="#E8287C" strokeWidth="2" strokeDasharray="3 3" />
        {dots.map(([x, y]) => <circle key={x} cx={x} cy={y} r={y === 18 ? 5 : 3.4} fill={y === 18 ? '#E8287C' : '#CDB8F0'} />)}
        <text x="205" y="22" fill="#FFF4E3" fontSize="13" fontWeight="700">+{YOYO_G} g</text>
        <text x="172" y="66" fill="#FFD23D" fontSize="13" fontWeight="700">+{TREND_MOVE_G} g</text>
      </svg>
      <figcaption className="mt-1 flex gap-4 text-[13px] text-lilas" aria-hidden>
        <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-lilas" />tes pesées</span>
        <span className="flex items-center gap-1.5"><i className="h-1 w-5 rounded-full bg-soleil" />ta tendance</span>
      </figcaption>
    </figure>
  );
}

function Bullet({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <li className="flex gap-2.5">
      <span aria-hidden className={`mt-[7px] size-2 shrink-0 rotate-45 ${dark ? 'bg-encre' : 'bg-soleil'}`} />
      <span className="min-w-0">{children}</span>
    </li>
  );
}
