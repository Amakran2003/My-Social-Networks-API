# My Social Networks API

API de réseau social autour des événements, réalisée avec **Express**, **TypeScript** et une architecture orientée objet simple.

## 1. Lancer le projet

Prérequis : Node.js 18 ou plus récent.

```bash
npm install
npm run dev
```

L'API démarre sur `http://localhost:3000`.

Pour compiler et lancer la version JavaScript :

```bash
npm run build
npm start
```

Tester que l'API fonctionne :

```http
GET http://localhost:3000/api/health
```

## 2. Organisation du code

```text
src/
├── app.ts                         # Configuration d'Express
├── server.ts                      # Démarrage du serveur
├── controllers/
│   └── ResourceController.ts      # Routes CRUD réutilisables
├── data/
│   ├── Database.ts                # Lecture et écriture des données JSON
│   └── types.ts                   # Types et collections
├── middlewares/
│   └── errorHandler.ts            # Gestion des erreurs
├── routes/
│   └── apiRoutes.ts               # Déclaration des endpoints
└── services/
    ├── ApiError.ts                # Erreur API
    └── ApiService.ts               # Règles métier
```

- **Database** : sauvegarde les données dans `data/db.json`.
- **ApiService** : applique les règles du cahier des charges.
- **ResourceController** : crée les cinq opérations CRUD pour chaque ressource.
- **apiRoutes** : relie les URLs aux contrôleurs.

C'est volontairement une petite architecture : une classe pour les données, une classe pour la logique métier et un contrôleur générique.

## 3. Endpoints

Toutes les routes sont préfixées par `/api`.

| Ressource | URL |
|---|---|
| Utilisateurs | `/api/users` |
| Événements | `/api/events` |
| Groupes | `/api/groups` |
| Fils de discussion | `/api/threads` |
| Messages | `/api/messages` |
| Commentaires de messages | `/api/message-comments` |
| Albums | `/api/albums` |
| Photos | `/api/photos` |
| Commentaires de photos | `/api/photo-comments` |
| Sondages | `/api/polls` |
| Réponses aux sondages | `/api/poll-answers` |
| Types de billets | `/api/ticket-types` |
| Billets achetés | `/api/tickets` |
| Liste des choses à apporter | `/api/shopping-items` |
| Covoiturages (bonus) | `/api/carpools` |

Chaque ressource possède les mêmes opérations :

| Méthode | URL | Action |
|---|---|---|
| GET | `/api/users` | Lister |
| GET | `/api/users/:id` | Lire un élément |
| POST | `/api/users` | Créer |
| PATCH | `/api/users/:id` | Modifier |
| DELETE | `/api/users/:id` | Supprimer |

Remplace `users` par la ressource souhaitée.

## 4. Exemples de données

### Créer un utilisateur

```http
POST /api/users
Content-Type: application/json
```

```json
{
  "firstName": "Amine",
  "lastName": "Dupont",
  "email": "amine@example.com"
}
```

L'email doit être unique.

### Créer un événement

Il faut d'abord créer un utilisateur : son `id` devient l'identifiant de l'organisateur.

```http
POST /api/events
Content-Type: application/json
```

```json
{
  "name": "Soirée de lancement",
  "description": "Présentation du nouveau projet.",
  "startDate": "2026-12-20T18:00:00.000Z",
  "endDate": "2026-12-20T23:00:00.000Z",
  "location": "Paris",
  "coverPhoto": "https://example.com/event.jpg",
  "visibility": "public",
  "organizers": ["ID_UTILISATEUR"],
  "participants": [],
  "ticketingEnabled": true,
  "shoppingListEnabled": true,
  "carpoolEnabled": true
}
```

Valeurs possibles pour `visibility` : `public` ou `private`.

### Créer un groupe

```json
{
  "name": "Développeurs de Paris",
  "description": "Un groupe pour échanger.",
  "icon": "💻",
  "coverPhoto": "https://example.com/group.jpg",
  "type": "public",
  "admins": ["ID_UTILISATEUR"],
  "members": [],
  "allowMemberPosts": true,
  "allowMemberEvents": false
}
```

Valeurs possibles pour `type` : `public`, `private` ou `secret`.

## 5. Règles métier principales

- Deux utilisateurs ne peuvent pas avoir le même email.
- Un événement doit avoir au moins un organisateur. Sa date de fin doit être après sa date de début.
- Un groupe doit avoir au moins un administrateur.
- Un fil de discussion est lié à un groupe **ou** à un événement, jamais aux deux.
- Pour écrire dans un fil, l'utilisateur doit appartenir au groupe ou participer à l'événement.
- Les photos et leurs commentaires sont réservés aux participants de l'événement.
- Un sondage est créé par un organisateur. Chaque participant ne répond qu'une fois à chaque question.
- La billetterie doit être activée sur un événement public. Un email ne peut obtenir qu'un billet par événement et la quantité est limitée.
- La liste des choses à apporter doit être activée. Un même élément ne peut être ajouté deux fois au même événement.
- Le covoiturage est optionnel et doit être activé sur l'événement. `maxTimeDifference` est exprimé en minutes.

Pour ajouter un participant ou un membre, utilise `PATCH` sur l'événement ou le groupe avec les tableaux `participants` ou `members`.

Un événement peut aussi recevoir un `groupId` facultatif. Dans ce cas, les membres et administrateurs du groupe sont ajoutés automatiquement aux participants. Si `allowMemberEvents` est désactivé, seuls les administrateurs du groupe peuvent être organisateurs. Si `allowMemberPosts` est désactivé, seuls les administrateurs peuvent publier dans le fil du groupe.

## 6. Documentation Postman

La collection est dans : `postman/My Social Networks API.postman_collection.json`.

1. Ouvre Postman.
2. Clique sur **Import**.
3. Sélectionne le fichier JSON de `postman/`.
4. Démarre le serveur et utilise les requêtes de la collection.

La variable `baseUrl` vaut `http://localhost:3000` par défaut.

**Lien de publication Postman :** à compléter après avoir publié la collection depuis ton compte Postman. Je ne mets pas de faux lien public.

## 7. Choix faits pour garder le projet simple

- Les données sont sauvegardées dans un fichier JSON local (`data/db.json`) : aucune base de données à installer.
- Les images sont représentées par des URLs (`coverPhoto`, `url`) : l'upload de fichiers n'est pas inclus.
- Il n'y a pas d'authentification : le cahier des charges fourni ne décrit pas de système de connexion. Les identifiants utilisateur sont transmis dans les données des requêtes.
- La suppression d'une ressource ne supprime pas automatiquement ses ressources liées.

Cette version est conçue pour un projet pédagogique et pour comprendre les bases d'une API REST en POO. Pour une mise en production, il faudrait notamment ajouter une vraie base de données, une authentification et des tests automatisés.
