# ByMap – Mini console de modération

Test de sélection PFE 2027 (PRD-01) – Ghofran Hajjej

Console web permettant de traiter les signalements de publications et d’en garder une trace.

## Stack

- API : Node.js, Express, Mongoose, JWT, bcrypt
- Base : MongoDB 4.4 (Docker, replica set à un nœud)
- Interface : Angular 20
- Tests : Jest et Supertest

## Installation

Prérequis : Node.js 20.19 ou plus, Docker Desktop.

1. Démarrer MongoDB, depuis la racine du projet :
   ```bash
   docker compose up -d
   docker compose ps   # attendre « healthy »
   ```
2. Configurer et lancer l’API :
   ```bash
   cd api
   npm install
   cp .env.example .env   # renseigner JWT_SECRET et SEED_PASSWORD
   npm run seed           # attention : réinitialise la base
   npm start              # http://localhost:3000
   ```
3. Lancer l’interface, dans un second terminal :
   ```bash
   cd web
   npm install
   npm start              # http://localhost:4200
   ```

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@demo.test | valeur de `SEED_PASSWORD` |
| Modérateur | moderator@demo.test | valeur de `SEED_PASSWORD` |

## Données de démonstration

Le seed crée 3 villes, 10 zones, 52 utilisateurs, 200 publications et 60 signalements sur 30 jours. Toutes les données sont synthétiques.

| Collection | Champs principaux |
|---|---|
| cities | name |
| zones | name, city |
| users | name, email, passwordHash, role, city, warnings, suspendedAt |
| posts | author, zone, city, text, status, createdAt |
| reports | post, reporter, city, reason, status, decision (action, justification, by, at), createdAt |
| auditlogs | actor, action, targetType, target, before, after, at |

Motifs : `spam`, `scam`, `hate`, `other`.

## API

| Méthode et route | Accès |
|---|---|
| `POST /api/auth/login` | public |
| `GET /api/reports` (status, reason, city, page, limit) | modérateur, admin |
| `GET /api/reports/:id` | modérateur, admin |
| `POST /api/reports/:id/decision` | modérateur, admin (suspension : admin) |
| `GET /api/stats` | modérateur, admin |
| `GET /api/audit-logs` | admin |

Actions de décision : `dismiss`, `remove_post`, `warn_author`, `suspend_author`. Un motif écrit est obligatoire.

## Tests

```bash
cd api
npm test
```

9 tests d’API couvrant l’authentification, les permissions, la validation, la clôture groupée et les statistiques.

## Choix techniques

- **Transaction** : une décision modifie la publication ou l’auteur, clôt tous les signalements ouverts et écrit le journal. Tout réussit ou tout est annulé, ce qui impose un replica set.
- **Ville copiée** dans les publications et signalements : filtres et statistiques sans jointure.
- **Index** `status + createdAt` pour la file, du plus ancien au plus récent.
- **Utilisateur relu à chaque requête** : une suspension prend effet immédiatement.
- **Journal en ajout seul** : aucune route d’écriture, et Mongoose bloque les modifications.
- **MongoDB 4.4** : le processeur de ma machine ne prend pas en charge AVX, requis depuis MongoDB 5.0.

Hypothèse : suspendre un auteur ne retire pas automatiquement sa publication.

## Limites connues

- Les tests simulent les modèles : ils ne s’exécutent pas sur une vraie base MongoDB.
- Un accès direct à la base permet de modifier le journal.
- Pas de limitation du nombre de tentatives de connexion.
- Token conservé dans `sessionStorage`, donc exposé en cas de faille XSS.
- Le journal affiche uniquement les 100 dernières entrées, sans pagination.
- MongoDB 4.4 n’est plus maintenu : à mettre à jour en production.

## Usage de l’IA

Projet réalisé avec Claude (Anthropic), utilisé pour générer le code. J’ai installé l’environnement, exécuté et testé l’application.

## Sources

Documentation officielle d’Express, Mongoose, MongoDB, Angular et Jest.
