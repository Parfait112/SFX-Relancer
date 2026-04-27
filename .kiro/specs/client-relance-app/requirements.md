# Document de Exigences

## Introduction

`client-relance-app` est une application de relance client automatisée pour une entreprise de logistique (transport aérien, maritime, routier). Elle est composée d'un worker Node.js/TypeScript qui s'exécute périodiquement pour envoyer des emails de relance aux clients ayant des cotations en attente, et d'un dashboard Next.js permettant à un administrateur de configurer les règles de relance, les templates email et de consulter les journaux d'audit.

L'application est structurée en monorepo pnpm avec deux packages (`server`, `web`), deux bases de données SQL Server dédiées (`relance_web`, `relance_worker`), et une connexion en lecture seule vers la base principale BrainOpx.

---

## Glossaire

- **Worker** : Service Node.js/TypeScript (`packages/server`) qui s'exécute périodiquement pour détecter et envoyer les relances. Futur service Windows.
- **Dashboard** : Application Next.js (`packages/web`) permettant à l'Admin de configurer et surveiller l'application.
- **BrainOpx** : Base de données SQL Server principale de l'entreprise, accessible en lecture seule par le Worker.
- **relance_web** : Base de données SQL Server dédiée au Dashboard (utilisateurs, templates, logs, configuration).
- **relance_worker** : Base de données SQL Server dédiée au Worker (suivi des cotations en cours de relance).
- **Cotation** : Enregistrement dans BrainOpx représentant une demande de prix de transport pour un client.
- **Relance** : Email envoyé automatiquement à un client pour une cotation restée en attente d'approbation.
- **Type_Transport** : Catégorie de transport d'une cotation : `Aérien`, `Maritime` ou `Route`.
- **Statut_Cotation** : État d'une cotation dans `relance_worker` : `pending`, `approved` ou `stopped`.
- **Template** : Modèle HTML d'email paramétrable avec des variables `{{variable}}`.
- **Relay_Config** : Configuration des délais de relance par type de transport et numéro de relance.
- **SMTP_Config** : Configuration du compte SMTP Outlook utilisé pour l'envoi des emails.
- **Audit_Log** : Enregistrement traçant chaque tentative d'envoi de relance.
- **Admin** : Unique rôle utilisateur du Dashboard, disposant de tous les droits de configuration.
- **JWT** : JSON Web Token utilisé pour l'authentification des sessions Dashboard.
- **Template_Engine** : Composant du Worker responsable de la substitution des variables dans les Templates.
- **Monorepo** : Dépôt unique géré avec pnpm workspaces contenant les packages `server` et `web`.

---

## Exigences

### Exigence 1 : Cycle d'exécution du Worker

**User Story :** En tant qu'administrateur, je veux que le Worker s'exécute automatiquement à intervalle régulier, afin que les relances soient envoyées sans intervention manuelle.

#### Critères d'acceptation

1. THE Worker SHALL s'exécuter selon un intervalle configurable, dont la valeur par défaut est 30 minutes.
2. WHEN le cycle d'exécution démarre, THE Worker SHALL se connecter à BrainOpx et récupérer toutes les cotations dont le champ `date_transmission` est renseigné et dont l'état est `en attente`.
3. WHEN la récupération des cotations BrainOpx échoue, THE Worker SHALL enregistrer l'erreur dans les Audit_Logs et interrompre le cycle en cours sans planter le processus.
4. WHILE le Worker est en cours d'exécution, THE Worker SHALL traiter chaque cotation récupérée de manière séquentielle.

---

### Exigence 2 : Détection et envoi des relances

**User Story :** En tant qu'administrateur, je veux que le Worker détecte automatiquement les cotations nécessitant une relance et envoie l'email correspondant, afin que les clients soient relancés au bon moment.

#### Critères d'acceptation

1. WHEN le Worker traite une cotation, THE Worker SHALL vérifier le Type_Transport de la cotation et récupérer les délais configurés dans Relay_Config pour ce type.
2. WHEN le délai écoulé depuis `date_transmission` (ou `date_derniere_relance`) dépasse le seuil configuré pour le prochain numéro de relance, THE Worker SHALL envoyer l'email de relance correspondant au client.
3. THE Worker SHALL limiter à 3 le nombre maximum de relances par cotation et par Type_Transport.
4. WHEN le nombre maximum de relances est atteint pour une cotation, THE Worker SHALL mettre à jour le Statut_Cotation à `stopped` dans `relance_worker`.
5. WHEN une relance est envoyée avec succès, THE Worker SHALL incrémenter le compteur de relances et mettre à jour `date_derniere_relance` dans `relance_worker`.
6. IF l'envoi d'un email échoue, THEN THE Worker SHALL enregistrer l'erreur dans les Audit_Logs et conserver le Statut_Cotation à `pending` pour une nouvelle tentative au prochain cycle.

---

### Exigence 3 : Synchronisation des statuts de cotation

**User Story :** En tant qu'administrateur, je veux que le Worker détecte automatiquement les cotations approuvées dans BrainOpx, afin que les relances s'arrêtent dès qu'une cotation n'est plus en attente.

#### Critères d'acceptation

1. WHEN une cotation présente dans `relance_worker` avec le Statut_Cotation `pending` n'apparaît plus dans BrainOpx avec l'état `en attente`, THE Worker SHALL mettre à jour le Statut_Cotation à `approved`.
2. WHEN le Statut_Cotation d'une cotation passe à `approved`, THE Worker SHALL cesser tout envoi de relance pour cette cotation.
3. WHEN le Worker détecte une nouvelle cotation BrainOpx éligible absente de `relance_worker`, THE Worker SHALL créer un enregistrement dans `relance_worker` avec le Statut_Cotation `pending`, le compteur de relances à 0, et les informations client récupérées depuis `tn_Clients`.

---

### Exigence 4 : Récupération des données client depuis BrainOpx

**User Story :** En tant que développeur, je veux que le Worker récupère l'email du client depuis BrainOpx via `code_client`, afin de pouvoir envoyer les relances à la bonne adresse.

#### Critères d'acceptation

1. WHEN le Worker traite une cotation, THE Worker SHALL récupérer l'email du client en joignant la table `tn_Clients` sur le champ `code_client`.
2. IF aucun email n'est trouvé pour un `code_client` donné, THEN THE Worker SHALL enregistrer un Audit_Log avec le statut `erreur` et ignorer la cotation pour ce cycle.
3. THE Worker SHALL accéder à BrainOpx en lecture seule, sans effectuer aucune opération d'écriture sur cette base.

---

### Exigence 5 : Composition et envoi des emails

**User Story :** En tant qu'administrateur, je veux que les emails de relance soient composés à partir de templates HTML configurables avec des variables dynamiques, afin de personnaliser les messages envoyés aux clients.

#### Critères d'acceptation

1. WHEN le Worker compose un email de relance, THE Worker SHALL sélectionner le Template correspondant au Type_Transport et au numéro de relance dans `email_templates`.
2. THE Template_Engine SHALL remplacer les variables `{{nom_client}}`, `{{numero_cotation}}`, `{{date_transmission}}`, `{{type_transport}}` et `{{numero_relance}}` par les valeurs réelles de la cotation avant l'envoi.
3. IF aucun Template n'est trouvé pour la combinaison Type_Transport et numéro de relance, THEN THE Worker SHALL enregistrer un Audit_Log avec le statut `erreur` et ignorer l'envoi pour cette cotation.
4. THE Worker SHALL envoyer les emails via Nodemailer en utilisant la SMTP_Config (compte Outlook) stockée dans `relance_web`.
5. THE Template_Engine SHALL produire un résultat identique lors de deux substitutions successives avec les mêmes variables (propriété d'idempotence).

---

### Exigence 6 : Configuration des délais de relance

**User Story :** En tant qu'administrateur, je veux configurer les délais de relance par type de transport depuis le Dashboard, afin d'adapter les règles métier sans modifier le code.

#### Critères d'acceptation

1. THE Dashboard SHALL permettre à l'Admin de configurer les délais de relance pour chaque combinaison de Type_Transport et de numéro de relance (1, 2, 3).
2. THE Dashboard SHALL afficher les délais par défaut suivants lors de la première configuration : Aérien 1ère=24h, 2ème=48h, 3ème=72h ; Maritime 1ère=48h, 2ème=96h, 3ème=168h ; Route 1ère=48h, 2ème=96h, 3ème=168h.
3. WHEN l'Admin soumet une modification de Relay_Config, THE Dashboard SHALL valider que chaque délai est un entier positif exprimé en heures avant de persister la valeur.
4. IF une valeur de délai soumise n'est pas un entier positif, THEN THE Dashboard SHALL afficher un message d'erreur explicite et rejeter la modification.
5. WHEN une Relay_Config est modifiée, THE Worker SHALL utiliser les nouvelles valeurs dès le prochain cycle d'exécution.

---

### Exigence 7 : Gestion des templates email

**User Story :** En tant qu'administrateur, je veux créer et modifier des templates HTML d'email depuis le Dashboard, afin de personnaliser le contenu des relances par type de transport et numéro de relance.

#### Critères d'acceptation

1. THE Dashboard SHALL permettre à l'Admin de créer, modifier et supprimer des Templates HTML pour chaque combinaison de Type_Transport et de numéro de relance.
2. THE Dashboard SHALL afficher la liste des variables disponibles (`{{nom_client}}`, `{{numero_cotation}}`, `{{date_transmission}}`, `{{type_transport}}`, `{{numero_relance}}`) lors de l'édition d'un Template.
3. WHEN l'Admin soumet un Template, THE Dashboard SHALL vérifier que le contenu HTML n'est pas vide avant de persister.
4. IF l'Admin tente de supprimer un Template associé à une Relay_Config active, THEN THE Dashboard SHALL afficher un avertissement de confirmation avant de procéder à la suppression.
5. THE Template_Engine SHALL produire le même résultat HTML pour un même Template et un même jeu de variables, quelle que soit l'ordre d'application des substitutions (propriété de confluence).

---

### Exigence 8 : Configuration SMTP

**User Story :** En tant qu'administrateur, je veux configurer le compte SMTP Outlook depuis le Dashboard, afin que le Worker puisse envoyer les emails de relance.

#### Critères d'acceptation

1. THE Dashboard SHALL permettre à l'Admin de saisir et modifier l'adresse email expéditrice et le mot de passe du compte SMTP_Config.
2. WHEN l'Admin soumet une nouvelle SMTP_Config, THE Dashboard SHALL tester la connexion SMTP avant de persister la configuration.
3. IF le test de connexion SMTP échoue, THEN THE Dashboard SHALL afficher le message d'erreur retourné par le serveur SMTP et conserver l'ancienne configuration.
4. THE Dashboard SHALL masquer le mot de passe SMTP dans l'interface après enregistrement, en n'affichant que des caractères de substitution.
5. THE Worker SHALL recharger la SMTP_Config depuis `relance_web` à chaque cycle d'exécution.

---

### Exigence 9 : Authentification du Dashboard

**User Story :** En tant qu'administrateur, je veux m'authentifier sur le Dashboard avec un nom d'utilisateur et un mot de passe, afin de protéger l'accès à la configuration de l'application.

#### Critères d'acceptation

1. WHEN un utilisateur soumet ses identifiants sur la page de connexion, THE Dashboard SHALL vérifier le nom d'utilisateur et le mot de passe hashé dans la table `users` de `relance_web`.
2. WHEN l'authentification réussit, THE Dashboard SHALL émettre un JWT signé avec une durée de validité configurable et le stocker côté client.
3. IF les identifiants soumis sont incorrects, THEN THE Dashboard SHALL retourner un message d'erreur générique sans préciser si c'est le nom d'utilisateur ou le mot de passe qui est erroné.
4. WHILE un JWT valide est présent, THE Dashboard SHALL autoriser l'accès à toutes les pages protégées sans redemander les identifiants.
5. WHEN le JWT expire ou est absent, THE Dashboard SHALL rediriger l'utilisateur vers la page de connexion.
6. THE Dashboard SHALL stocker les mots de passe utilisateurs sous forme hashée (bcrypt) dans la table `users`.

---

### Exigence 10 : Consultation des journaux d'audit

**User Story :** En tant qu'administrateur, je veux consulter les journaux d'audit depuis le Dashboard, afin de suivre l'historique des relances envoyées et détecter les erreurs.

#### Critères d'acceptation

1. THE Dashboard SHALL afficher la liste des Audit_Logs avec les champs : `cotation_id`, `client_email`, `date_envoi`, `type_relance`, `statut_envoi`, et `erreur` (si applicable).
2. THE Dashboard SHALL permettre à l'Admin de filtrer les Audit_Logs par Type_Transport, statut d'envoi, et plage de dates.
3. THE Worker SHALL créer un Audit_Log pour chaque tentative d'envoi de relance, qu'elle soit réussie ou en erreur.
4. THE Worker SHALL créer un Audit_Log pour chaque erreur de connexion à BrainOpx ou à SMTP_Config.
5. WHEN un Audit_Log est créé, THE Worker SHALL y enregistrer le message d'erreur complet en cas d'échec.

---

### Exigence 11 : Structure monorepo et isolation des packages

**User Story :** En tant que développeur, je veux que l'application soit structurée en monorepo pnpm avec des packages isolés, afin de maintenir une séparation claire entre le Worker et le Dashboard.

#### Critères d'acceptation

1. THE Monorepo SHALL organiser le code en deux packages distincts : `packages/server` pour le Worker et `packages/web` pour le Dashboard.
2. THE Worker SHALL utiliser un client Prisma dédié connecté à `relance_worker` et une connexion SQL Server séparée pour BrainOpx.
3. THE Dashboard SHALL utiliser un client Prisma dédié connecté à `relance_web`.
4. THE Worker SHALL accéder à `relance_web` uniquement pour lire la SMTP_Config et les Templates, sans partager le client Prisma du Dashboard.
5. THE Monorepo SHALL utiliser pnpm workspaces pour la gestion des dépendances inter-packages.

---

### Exigence 12 : Qualité et maintenabilité du code

**User Story :** En tant que développeur, je veux que le code soit écrit en TypeScript strict avec une architecture modulaire, afin de faciliter la maintenance et l'évolution de l'application.

#### Critères d'acceptation

1. THE Worker SHALL être écrit en TypeScript avec le mode strict activé (`strict: true` dans `tsconfig.json`).
2. THE Dashboard SHALL être écrit en TypeScript avec le mode strict activé (`strict: true` dans `tsconfig.json`).
3. THE Dashboard SHALL utiliser les Server Components Next.js par défaut et ne placer aucune logique métier dans les Client Components.
4. THE Monorepo SHALL organiser chaque responsabilité fonctionnelle dans un fichier séparé (connexion BD, logique de relance, envoi email, etc.).
5. THE Monorepo SHALL ne contenir aucun fichier README ni commentaire de code non fonctionnel.
