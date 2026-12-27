# Battle du Bide · Direction artistique

> « Coucher de soleil sur le ring » : un jeu de combat arcade des années 90, en bande dessinée, sous un ciel de fin de journée.

Le canevas de design complet (planches, écrans, galerie, sons) est ici : **[canevas de DA](https://claude.ai/artifact/LkTsuFTThcf2AUkyQ8k4Gx)**.
Ses sources sont versionnées dans [`design/canvas/`](../design/canvas/), et l'atelier qui a servi à mettre au point les combattants dans [`design/atelier/`](../design/atelier/).

## 1. Intentions

- **Arcade, pas fitness.** On ne montre jamais de balance, de mètre ruban ni de « avant/après ». On montre un ring, des gants, des barres de vie.
- **Bon enfant.** Les combattants sont des personnages de BD, ronds et expressifs. Le commentateur chambre le *joueur*, jamais son corps.
- **Lisible au pouce.** Écrans mobiles, gros boutons (48 px minimum), un seul geste principal par écran.
- **Inspiration** : l'énergie graphique de Streets of Nice (aplats saturés, contours épais, trames, typographie qui claque), transposée dans un univers de boxe.

## 2. Palette

| Jeton | Couleur | Usage |
|---|---|---|
| `nuit` | `#1C0E33` | fond de l'app |
| `encre` | `#140A22` | contours, ombres portées, barres |
| `violet` | `#2A1548` | cartes |
| `violet-2` | `#3A1F5E` | cartes en relief, boutons secondaires |
| `prune` | `#5A2A7A` | filets, bords discrets, immeubles |
| `magenta` | `#E8287C` | ciel, accents, bouton « super » |
| `orange` | `#F7893B` | ciel bas, avertissements |
| `soleil` | `#FFD23D` | action principale, PV, titres |
| `rouge` | `#D22B3A` | rubans, dégâts encaissés |
| `neon` | `#2BB5FF` | jauge de super, adversaire, confirmations |
| `creme` | `#FFF4E3` | texte |
| `lilas` | `#CDB8F0` | texte secondaire |

Les jetons sont déclarés dans [`src/app/globals.css`](../src/app/globals.css) (`@theme` de Tailwind v4) et utilisables partout (`bg-soleil`, `text-lilas`…).

Le décor est **peint** (encre et aquarelle, dans l'esprit des combattants) : le **ring** sur les toits au coucher du soleil, le **vestiaire** (pesée, profil, création du combattant) et la **façade de la salle** (connexion). Derrière les écrans, le fond de l'app est la nuit, avec une lueur magenta en haut et la trame de points d'une page de BD.

La **flamme du ring** embellit le ring peint par paliers : braseros allumés sur les poteaux (7 jours), guirlandes de fanions et faisceaux de projecteurs (14 jours), cordes d'or et feu d'artifice (30 jours). Quatre images, un même cadrage : `ringDecor(palier)`, dans [`src/lib/art.ts`](../src/lib/art.ts).

## 3. Typographie

- **Lilita One** (titres, boutons, chiffres de combat) : ronde, épaisse, arcade.
- **Rubik** (texte), dont l'*italique 900* pour les onomatopées (« CROCHET », « K.O. ») avec contour d'encre.
- Les polices sont embarquées (`@fontsource`), sans appel à un service externe.

## 4. Composants

Tout est dans [`src/components/ui.tsx`](../src/components/ui.tsx) et dans les classes de [`src/app/globals.css`](../src/app/globals.css). Un écran se compose avec ces pièces, il n'en invente pas.

- **Scène peinte** (`RingScene`) : `place` (ring, vestiaire, salle), `flame` (palier de la flamme), `voile` (assombrit le haut pour un titre ou des barres de vie). Elle ouvre l'écran ; ce qui s'affiche par-dessus est écrit avec un contour d'encre (`.stroke-text`, `.extrude`).
- **Face-à-face** (`FaceOff`) : deux camps qui respirent, en grand ; en équipe, le second derrière le premier. **Médaillon** (`Portrait`) : le gros plan d'un combattant dans un rond, blasé tant qu'il ne s'est pas pesé.
- **Trois surfaces**, de la plus forte à la plus discrète : l'**affiche** (`.affiche`, papier crème à trame orange, une ou deux par écran au plus : ce qu'il y a à voir ou à fêter), la **carte** (`.card`, violet en relief), le **cadre** (`.card-line`).
- **Titre de section** (`SectionTitle`) : un éclat jaune penché, puis le titre ; une information à droite si besoin. Le `.label` en petites capitales est réservé aux champs et aux légendes.
- **Tuiles** (`.tuile`) : les trois gestes du jour (pesée, sport, super). Sombre = à faire, pleine couleur et coche = fait.
- **Vignettes** (`Sticker`) : objets peints à liseré blanc, comme des autocollants. Elles illustrent les badges, les sports, les nouvelles du fil. Toujours décoratives : le texte voisin dit la même chose. Pas encore obtenu : grisée (`off`).
- **Icônes** (`Icon`) : réservées aux commandes (retour, aide, lecture, partage) et aux petites légendes.
- **Boutons** : pilule épaisse, reflet franc en haut, ombre franche en bas (`.btn`, variantes `-soleil`, `-magenta`, `-violet`, `-cyan`, `-ghost`). Un seul bouton `soleil` en grand par écran.
- **Bulles** (`.bulle`) : ce que disent les joueurs, en bulle de BD à côté de leur médaillon ; les siennes sont jaunes, à droite. Le commentateur du combat parle aussi en bulle, à côté du micro.
- **Rubans** : bandeau penché (`skewX`) avec ombre dure, pour les annonces de scène (« COUP CHARGÉ ! », « FIN DU ROUND »).
- **Barres de vie** : biseautées, un cran tous les 25 PV, en miroir de chaque côté du médaillon « ROUND » ; la partie perdue ce soir reste rouge, et la barre vire à la braise sous 25 PV.
- **Éclats** : étoile jaune à 12 branches, texte magenta contouré, pour chaque coup du replay.
- **Jauge de super** : 7 crans biseautés qui s'allument en bleu néon.
- **Barre du bas** : Battles, Profil, et au centre le gant de la **Pesée**, qui dépasse. Il est jaune avec une pastille tant que la pesée du jour n'est pas faite.

**Provenance des dessins** (`public/bd/v2/`) : décors et vignettes générés le 27 décembre 2026 avec Higgsfield, à partir de descriptions en anglais et du ring peint d'origine comme référence de style, puis découpés et allégés. Un fichier publié n'est jamais réécrit.

## 5. Le combattant

Le combattant est **généré** (SVG), pas dessiné à la main : une même fonction fabrique toutes les variantes, à toutes les corpulences et dans toutes les poses.

- **Vue de trois quarts**, contours lisses (splines), ombrage BD en deux tons (ombre + reflet) par masques.
- **Corpulence = IMC réel** : un paramètre `k` va de 1 (IMC ≥ 40) à 0 (IMC ≤ 23, « forme équilibrée »). Six silhouettes clés, S1 à S6. Quand la tendance franchit une silhouette clé, l'app annonce une **« Transformation ! »**.
- **Apparence** : 2 gabarits, 8 carnations nommées sans référence ethnique (Porcelaine → Ébène), yeux, nez, lèvres, 12 coiffures, 9 couleurs de cheveux, 6 barbes, 5 accessoires, 3 âges (rides, sourcils clairs), 5 tenues (boxe, catch, kimono, MMA, survêt rétro) et 3 couleurs (principale, liseré, gants).
- **Poses** : garde, coup, coup encaissé, plus une version « fantôme » pour l'adversaire attendu.
- **Galerie** de 12 personnages prêts à jouer (Le Bulldozer, La Fusée, La Mamie Cogneuse, Papy Uppercut, El Tornado, La Ceinture Noire, Le Bûcheron, La Punk, Le Groove, Le Geek, La Reine du Ring, Le Chauve Furieux), que chacun retouche ensuite.

Le générateur de l'app ([`src/lib/fighter/gen.ts`](../src/lib/fighter/gen.ts)) est un portage exact de celui de l'atelier ([`design/atelier/fighter.js`](../design/atelier/fighter.js)) ; un test vérifie qu'ils produisent les mêmes tracés.

### 5.1 Le look « BD » (look par défaut)

La façon dont le jeu montre le combattant par défaut (le tracé du générateur, ci-dessus, reste le repli) : des catcheurs **masqués**, dessinés à l'encre dans l'esprit de la BD franco-belge, une image par pose. Le masque laisse voir les yeux et la bouche. On se reconnaît à un masque et à une couleur, pas à un visage.

- **Treize combattants au choix**, pour qu'un maximum de monde s'y retrouve : des ronds et des minces, des jeunes et des seniors, des femmes et des hommes, des peaux, des yeux et des cheveux de partout. Le Bide a aussi son dessin.

  | Combattant | Allure | Couleur | Liseré |
  |---|---|---|---|
  | Le Bulldozer | rond et têtu, peau claire | rouge | blanc |
  | La Reine du Ring | ronde et royale, peau noire, chignon afro | magenta | or |
  | El Tornado | grand et costaud, peau mate | vert | or |
  | La Comète | nette et précise, chinoise, longue queue-de-cheval noire | bleu | blanc |
  | Le Groove | cool et souple, peau noire, petites dreads | jaune | noir |
  | La Mamie Cogneuse | petite et redoutable, chignon blanc et lunettes | prune | blanc |
  | Le Capitaine | calme et solide, arabe, barbe noire et cheveux bouclés | prune | or |
  | La Fusée | vive et nerveuse, peau mate, queue-de-cheval | bleu | magenta |
  | Le Geek | grand et malin, très mince, lunettes carrées | bleu | or |
  | Le Sysadmin | geek lui aussi, la quarantaine bien entamée : grand, costaud, du bide, barbe poivre et sel, lunettes carrées | vert | noir |
  | La Lionne | crinière rousse, taches de rousseur, silhouette de tous les jours | vert | blanc |
  | Le Maestro | généreux et théâtral, tamoul, moustache et mèche grise | magenta | blanc |
  | Papy Uppercut | vieille école, sec, moustache blanche | rouge | blanc |

  **Règle de casting.** Un nom et un caractère, jamais une origine : pas de costume traditionnel, pas de symbole national, pas de cliché. Tous sont des athlètes d'aujourd'hui, avec la même dignité.
- **Une couleur par joueur**, pour le masque, la tenue et les gants ensemble : la palette du jeu, moins la couleur du liseré du combattant (sept teintes). Elle s'applique par un calque CSS : le gris du dessin (plis et ombres) multiplié par la teinte, limité à sa zone par un masque. Aucune image n'est recalculée.
- **Neuf poses** par combattant : garde, jab, élan, uppercut, coup encaissé, vol plané, K.O., victoire, endormi.
- **Sept gros plans d'expression** par combattant : défi, rage, panique, coup reçu, sonné, moqueur, blasé. Grotesques et drôles, jamais moqueurs du corps.
- **Récompenses** : la ceinture de champion dore la bande de taille ; les gants dorés pendent à la taille du combattant, par leurs lacets.
- **Corpulence** : le dessin ne change pas avec le poids. La « Transformation ! » est montrée par deux silhouettes unies (avant → après), tracées par le générateur à partir du poids réel.
- **Adversaire mystère** : tant qu'une place est libre, une silhouette sombre à liseré jaune et un point d'interrogation, tirés du dessin d'un combattant.
- **Repli** : tout combattant sans dessin garde le tracé du générateur.

**Le combat animé.** Avec ce look, le replay du soir devient un petit dessin animé, sur un décor peint (les toits au coucher du soleil), celui que la flamme du ring avait gagné ce soir-là. C'est de l'**animation limitée** : les poses dessinées s'échangent d'un coup, avec élans, arrêts sur image, traits de vitesse et poussière ; aux moments forts, le visage passe en **gros plan dans une case de BD** (rage de celui qui frappe, panique puis tête déformée de celui qui encaisse, rire du vainqueur).

| Ce soir-là | Séquence |
|---|---|
| Premier visionnage | Entrée des deux camps, face-à-face en gros plan, éclairs entre les regards, « VS » |
| Jab | Élan court, coup, case « PAF! » |
| Crochet | Poing armé, cri, coup, grande case « BOUM! », vol plané, étoiles, relevé |
| Crochet bloqué | Le coup armé fait « pschitt… », rire d'en face, puis le jab |
| Super | Aura, annonce du coup spécial du joueur sur un bandeau, rafale, poing d'énergie, adversaire calciné |
| Absent ou en retard | Il dort debout, un buisson traverse le ring, l'adversaire en tombe à la renverse |
| Le Bide | Il gonfle, charge ventre en avant, aplatit l'adversaire comme une crêpe |
| K.O. | Coup final en uppercut (ou coup de bide), vol plané, pose de victoire. Le vaincu frappe **avant** : il ne se relève pas pour répliquer |
| Double K.O. | Les deux se percutent au centre et s'envolent chacun de leur côté |
| Lendemain d'un K.O. | Bandeau « NOUVELLE MANCHE », barres de vie de nouveau pleines, score aux K.O. affiché entre les deux noms |

En équipe, le second combattant se tient derrière le premier ; il encaisse, tombe ou lève les bras avec lui. Les barres de vie et le commentaire suivent l'animation : les points de vie baissent à l'instant où le coup porte. Un combat dure de 12 à 20 secondes ; « Passer » et « Rejouer » restent disponibles à tout moment.

**L'accueil.** La page d'accueil est composée comme une affiche de combat : le ring peint, le titre, Le Bide bras levés au fond (l'adversaire de tout le monde), deux catcheurs qui se toisent devant lui, et la devise en bandeau au pied du ring. En dessous, une seule phrase et les boutons : les explications sont dans « Comment ça marche ? ». Aucun script : tout est rendu par le serveur.

Les images sont dans `public/bd/v1/`, leurs repères (taille, appui au sol, tête, main) dans [`src/lib/fighter/bd-sprites.ts`](../src/lib/fighter/bd-sprites.ts). Un fichier publié n'est jamais réécrit : un dessin modifié part dans `/bd/v2`. C'est le réglage par défaut (`DEFAULT_LOOK`, `src/lib/look.ts`). L'ancien dessin revient pour tous par `BDB_FIGHTER_STYLE=svg`, ou sur un seul appareil par le lien `/look/svg` (voir [le guide de déploiement](04-deploiement-coolify.md)).

## 6. Mouvement et son

- **Animations** courtes : `pop` (apparition avec rebond), `shake` (tremblement d'écran sur les gros coups), `floatup` (dégâts qui s'envolent), `rise` (carte ou feuille qui monte), `lueur` (halo des braseros). Les combattants respirent. Ces trois mouvements s'arrêtent si le joueur a demandé moins de mouvement.
- **Combat animé du look « BD »** (§5.1) : il n'est joué que si le joueur n'a pas demandé moins de mouvement. Sinon, le replay sobre (étapes fixes, sans déplacement) le remplace.
- **Bruitages** : la plupart sont synthétisés en direct (Web Audio, sans fichier) : pesée, coup chargé, coup bloqué, super, ouverture du combat, coup de coude ; et pour le combat animé : sifflement d'un coup, rebond, éclairs du face-à-face, ralenti, annonce du super, gonflement du Bide, « pschitt », ronflement, vent. Le jab, le crochet, le coup du K.O., la chute au tapis et la cloche sont de vrais sons (voir plus bas), avec leur version synthétisée en repli. Tous sont désactivables dans le profil.
- **Fabrication des autres bruitages** ([`src/lib/sound.ts`](../src/lib/sound.ts)) : chaque bruitage fabriqué superpose plusieurs couches. Un coup, c'est la claque du gant (bruit bref et aigu), la chair (bruit plus sourd), un « toc » médium et un grave qui plonge ; le crochet, le super et le K.O. y ajoutent de la saturation et une queue plus longue. La cloche du ring est faite de partiels inharmoniques, comme un métal frappé. Tous les sons passent par un limiteur et envoient une part dans une courte réverbération de salle, fabriquée sur place.
- **L'ambiance du ring** (combat animé) : un fond de salle discret pendant tout le combat (une rumeur d'arène, en boucle), et des réactions du public calées sur l'action. La salle acclame l'entrée des combattants et le coup de cloche, lâche un « OOOH ! » quand un crochet ou un coup du Bide porte, applaudit quand l'adversaire touche le tapis, soupire de déception sur un crochet bloqué ou devant celui qui ne s'est pas pesé, et se lève pour une ovation au K.O. Elle reste toujours quelques décibels sous les coups, et le bouton son la coupe comme le reste.
- **De vrais sons pour la salle et pour les coups** : une foule ne se fabrique pas de façon crédible par le code (un premier essai, des voix synthétiques, sonnait faux et a été retiré), et un vrai coup de poing a un claquement qu'un calcul n'imite pas bien. Ces sons sont donc des fichiers audio, dans `public/son/v1/` (dix-sept MP3, environ 420 Ko), listés dans [`src/lib/sound-files.ts`](../src/lib/sound-files.ts) : pour la salle, le fond, l'acclamation, deux « oooh », la déception, les applaudissements et l'ovation ; pour les coups, trois jabs, trois crochets, le coup du K.O., deux chutes au tapis et la cloche du ring. Plusieurs prises d'un même coup : il ne sonne jamais deux fois de suite pareil. Ils sont chargés au lancement du combat. Un fichier absent ou trop lent : la réaction de la salle est muette, et le coup garde sa version fabriquée par le code, qui reste en place comme repli.
- **Provenance de ces sons** : générés le 14 novembre 2026 avec ElevenLabs Sound Effects v2, à partir de descriptions en anglais (« a crowd of thousands erupts into a huge roar after a knockout… », « field recording inside a large sports arena, heard from far away… », « boxing foley: five separate very powerful hook punches… »), puis coupés, mis au même niveau et encodés avec ffmpeg. Les coups viennent de séries de plusieurs secondes, découpées coup par coup : générés un par un en très court, ils sortaient presque muets ou tout en extrême grave. Le fond de salle a été rendu bouclable : le lecteur boucle à l'intérieur du fichier, loin de ses bords. Avant toute mise en ligne, un son nouveau est **écouté par une personne** : les mesures ne disent pas si un son est beau.
- **Réglés pour un téléphone** : un petit haut-parleur ne restitue presque rien sous 200 à 300 Hz. Le poids d'un coup est donc porté par le médium autant que par le grave, et les niveaux sont hiérarchisés à l'écoute « téléphone » : super et K.O. devant, puis crochet, cloche, jab, et les effets d'ambiance (vent, ronflement) en retrait.
- **Vibrations** légères sur mobile pour les gros coups et le K.O.
