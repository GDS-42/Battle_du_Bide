# Battle du Bide 🥊⚖️

> **Que le meilleur perde !**

Un jeu de combat arcade entre amis, où ta perte de poids réelle devient tes coups.
Chaque matin, ta pesée charge ton coup. À 21 h, les combattants montent sur le ring. Chaque semaine est un round, et à la fin, le vainqueur remporte la ceinture.

## Ce que fait la V1

- **Connexion sans mot de passe** (lien magique par e-mail).
- **Ton combattant** : 12 personnages prêts à jouer, à retoucher (peau, visage, coiffure, barbe, accessoires, âge, tenue, couleurs). Sa corpulence suit ton IMC réel et s'affine au fil des semaines (« Transformation ! »).
- **Look « BD »** (look par défaut) : treize catcheurs masqués dessinés à l'encre, de tous âges et de toutes origines, une couleur au choix, et un replay du soir en combat animé. L'ancien dessin revient pour tous par `BDB_FIGHTER_STYLE=svg`, ou sur un seul appareil par `/look/svg`.
- **Battles** en duel, tournoi (3 à 8) ou équipes de 2 ; invitation par lien ou Signal ; date de départ au choix (dès le soir même) ; 4, 8 ou 12 rounds de 7 jours ; enjeu : gage, cagnotte déclarative ou honneur ; mode pudique (des %, jamais de kilos) ou transparent ; commentateur bon enfant ou trash talk.
- **La pesée du matin** en 10 secondes, puis l'écran **« Coup chargé »** : jab, crochet, jauge de super, garde. Un ou deux jours sautés d'affilée ne pénalisent pas (**jour off**).
- **Le sport du jour** : une séance déclarée en deux gestes ajoute un uppercut de 3 PV au combat du soir.
- **Le coup de pouce** : deux questions facultatives (ton âge, tes journées assises ou actives) renforcent un peu tes crochets, de 0 à 20 %. Tes rivaux voient le total, jamais tes réponses.
- **Le combat du soir** rejoué en animation, avec barres de vie, éclats, commentateur, vrais bruits de coups, public qui réagit et réactions des joueurs.
- **Le ring** : face-à-face, classement, rounds, flamme du ring (les jours d'affilée où tout le monde s'est pesé embellissent le décor à 7, 14 et 30 jours), fil de provocations, coups de coude, finale avec ceinture et partage de la cagnotte, revanche en un clic.
- **Notifications** (rappel du matin, combat prêt, série en jeu) et **app installable** sur l'écran d'accueil.
- **Badges et récompenses** : 21 badges (régularité, progression, sport, combat), un palmarès, des gants dorés à 21 jours de série et la ceinture de champion portée par le combattant.
- **Le bilan de round** : à la fin de chaque round, ton score, tes pesées, ta série et ta tendance, avec une image à envoyer à tes rivaux (PV et %, jamais de kilos).
- **Ta courbe** : tes pesées et ta tendance en kilos, dès la première pesée (échauffement compris) ; sur le ring, après chaque pesée et dans le profil (un mois, trois mois, un an ou tout l'historique). Tu glisses le doigt dessus pour lire un jour ; elle montre aussi ton plus bas, tes séances de sport, tes débuts de battle, ton rythme et le détail semaine par semaine. Visible par toi seul.
- **Ton IMC et ton prochain palier** : sous la courbe, ton IMC en clair, le prochain palier converti en kilos (35, 30, 27, 25, puis 23) et le chemin parcouru depuis ton départ. À 23, plus de palier : l'objectif devient de tenir. Visible par toi seul.
- **Tes données** : export CSV/JSON et suppression du compte.

## Démarrer

```bash
npm install
cp .env.example .env      # ajuster DATABASE_URL
npm run db:migrate
npm run demo:seed         # facultatif : données de démonstration
npm run dev
```

Puis http://localhost:3000. Sans serveur mail, le lien de connexion s'affiche à l'écran. Comptes de démo : `marc@demo.local`, `julie@demo.local`, `sam@demo.local`, `nadia@demo.local`.

Déploiement sur vos serveurs : **[guide Coolify](docs/04-deploiement-coolify.md)** (Docker Compose : l'app et PostgreSQL).

## Documentation

- [Concept du jeu](docs/01-concept.md) : règles, mécaniques de combat, formats, combattant, enjeux, écrans, périmètre.
- [Direction artistique](docs/02-direction-artistique.md) : palette, typographie, composants, générateur de combattant, sons. [Canevas de design](https://claude.ai/artifact/LkTsuFTThcf2AUkyQ8k4Gx).
- [Architecture technique](docs/03-architecture.md) : stack, moteur de jeu, données, sécurité, tâche planifiée, développement local.
- [Déploiement sur Coolify](docs/04-deploiement-coolify.md) : pas à pas, variables, sauvegardes, dépannage.
- [Les moteurs psychologiques du jeu](docs/05-moteurs-psychologiques.md) : pour chaque mécanique, le ressort sur lequel elle s'appuie (psychologie, économie comportementale, neurosciences, sociologie), son niveau de preuve, ses limites et la bibliographie.
- [Synthèse des recherches](docs/00-recherche.md) : sciences comportementales, gamification, concurrents, formes de jeu.

## Stack

Next.js 16 (App Router, React 19, TypeScript) · Tailwind CSS v4 · PostgreSQL 16 + Drizzle ORM · Web Push · Vitest · Docker.

Licence : [MIT](LICENSE).

## Feuille de route

| Phase | Contenu | Statut |
|---|---|---|
| 1. Concept | Règles du jeu, mécaniques, formats, périmètre V1 | ✅ Validé |
| 2. Design | Direction artistique, combattants paramétriques, maquettes, sons | ✅ Validé |
| 3. Code | PWA Next.js + PostgreSQL, déployable sur Coolify | ✅ V1 livrée |

## Licence

Battle du Bide est publié sous la **[licence MIT](LICENSE)** (© 2026 GDS-42) : chacun peut l'utiliser, le modifier, le partager et l'héberger, y compris à des fins commerciales, à condition de conserver la mention de copyright et le texte de la licence. Le logiciel est fourni tel quel, sans garantie.

Les dépendances (Next.js, React, Drizzle ORM, etc.) restent sous leurs propres licences, de même que les polices Lilita One et Rubik (SIL Open Font License 1.1).
