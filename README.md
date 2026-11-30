# Trouvé / Perdu — Gestion des objets perdus et trouvés sur le campus

Application web de petites annonces d'objets perdus ou trouvés sur un campus universitaire. L'API REST applique strictement l'ensemble des règles métier côté serveur, et l'interface web interagit avec l'API via Axios[cite: 1, 10].

## Architecture et technologies

- **Serveur & API** : Node.js avec Express, CORS, dotenv[cite: 1, 4]
- **Base de données & ORM** : MySQL avec Prisma[cite: 1, 5]
- **Interface utilisateur** : HTML5, CSS3, JavaScript (Axios via CDN)[cite: 1, 10]

Structure du projet :
- `backend/` : API REST (`/api/health`, `/api/items`), contrôleurs, routes et schéma Prisma[cite: 3, 4, 5]
- `frontend/` : Interface client (`index.html`, `style.css`, `app.js`)[cite: 4, 10]

---

## Prérequis

- **Node.js** (v18 ou supérieur) et **npm**
- **Serveur MySQL / MariaDB** actif en local (ex. XAMPP, WAMP ou service MySQL sur le port `3306`)
- **Git**

---

## Installation

1. Cloner le dépôt public :
   ```bash
   git clone [https://github.com/ameuramine04-boop/trouve-perdu.git](https://github.com/ameuramine04-boop/trouve-perdu.git)
   cd trouve-perdu