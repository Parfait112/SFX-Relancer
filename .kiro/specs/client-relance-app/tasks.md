# Plan d'implémentation : client-relance-app

## Vue d'ensemble

Implémentation en TypeScript strict d'un monorepo pnpm composé d'un worker Node.js (`packages/server`) et d'un dashboard Next.js (`packages/web`), avec trois connexions SQL Server.

## Tâches

- [x] 1. Initialiser la structure monorepo pnpm
  - Créer `package.json` racine avec `workspaces: ["packages/*"]`
  - Créer `pnpm-workspace.yaml`
  - Créer `packages/server/package.json` avec dépendances : `typescript`, `@prisma/client`, `mssql`, `nodemailer`, `@types/nodemailer`, `@types/mssql`, `ts-node`
  - Créer `packages/web/package.json` avec dépendances : `next`, `react`, `react-dom`, `@prisma/client`, `bcryptjs`, `jose`, `@types/bcryptjs`
  - Créer `packages/server/tsconfig.json` avec `strict: true`
  - Créer `packages/web/tsconfig.json` avec `strict: true`
  - _Exigences : 11.1, 11.5, 12.1, 12.2_

- [x] 2. Définir les schémas Prisma et générer les clients
  - [x] 2.1 Créer `packages/server/prisma/schema.prisma` avec le modèle `Quotation`
    - Configurer le provider `sqlserver` et `DATABASE_URL_WORKER`
    - _Exigences : 11.2, 3.3_
  - [x] 2.2 Créer `packages/web/prisma/schema.prisma` avec les modèles `User`, `SmtpConfig`, `RelayConfig`, `EmailTemplate`, `AuditLog`
    - Configurer le provider `sqlserver` et `DATABASE_URL`
    - _Exigences : 11.3, 6.1, 7.1, 8.1, 9.6, 10.1_
  - [x] 2.3 Créer les fichiers `.env.example` pour `packages/server` et `packages/web`
    - Lister toutes les variables d'environnement requises
    - _Exigences : 11.2, 11.3_

- [x] 3. Implémenter les connexions aux bases de données (Worker)
  - [x] 3.1 Créer `packages/server/src/db/prisma.ts` — client Prisma `relance_worker`
    - Instancier `PrismaClient` avec `DATABASE_URL_WORKER`
    - _Exigences : 11.2_
  - [x] 3.2 Créer `packages/server/src/db/brainopx.ts` — connexion mssql BrainOpx
    - Configurer `mssql` avec les variables `BRAINOPX_*`
    - Exposer `getCotationsEnAttente()` : SELECT cotations avec `date_transmission NOT NULL` et état `en attente`, jointure `tn_Clients` pour récupérer l'email
    - _Exigences : 1.2, 4.1, 4.3_
  - [x] 3.3 Créer `packages/server/src/db/web.ts` — connexion mssql `relance_web`
    - Exposer `getSmtpConfig()` et `getRelayConfigs()` et `getEmailTemplate(type, numero)`
    - _Exigences : 8.5, 11.4, 5.1_

- [x] 4. Implémenter le moteur de templates
  - [x] 4.1 Créer `packages/server/src/worker/template.ts`
    - Implémenter `substituteVariables(template: string, vars: TemplateVars): string`
    - Utiliser une regex globale pour remplacer `{{nom_client}}`, `{{numero_cotation}}`, `{{date_transmission}}`, `{{type_transport}}`, `{{numero_relance}}`
    - _Exigences : 5.2, 5.5, 7.5_
  - [ ]* 4.2 Écrire le test de propriété pour `substituteVariables` — Propriété 1 : Idempotence
    - **Propriété 1 : Idempotence du Template_Engine**
    - **Valide : Exigence 5.5** — `substituteVariables(substituteVariables(t, v), v) === substituteVariables(t, v)`
  - [ ]* 4.3 Écrire le test de propriété pour `substituteVariables` — Propriété 2 : Confluence
    - **Propriété 2 : Confluence**
    - **Valide : Exigence 7.5** — l'ordre d'application des substitutions ne change pas le résultat

- [x] 5. Implémenter l'envoi d'emails (Mailer)
  - [x] 5.1 Créer `packages/server/src/mailer/send.ts`
    - Implémenter `sendEmail(smtpConfig, to, subject, html): Promise<void>` via Nodemailer
    - Configurer le transport Outlook (host, port 587, TLS)
    - _Exigences : 5.4, 8.1_
  - [ ]* 5.2 Écrire les tests unitaires pour `sendEmail`
    - Tester l'échec de connexion SMTP et la propagation d'erreur
    - _Exigences : 2.6, 8.3_

- [x] 6. Implémenter la logique de synchronisation des statuts
  - [x] 6.1 Créer `packages/server/src/worker/sync.ts`
    - Implémenter `syncStatuts(brainopxIds: string[]): Promise<void>`
    - Mettre à jour `statut = 'approved'` pour les `Quotation{pending}` absentes de `brainopxIds`
    - Créer les nouvelles `Quotation{pending, compteur=0}` pour les cotations BrainOpx absentes de `relance_worker`
    - _Exigences : 3.1, 3.2, 3.3_
  - [ ]* 6.2 Écrire les tests unitaires pour `syncStatuts`
    - Tester la transition `pending → approved`
    - Tester la création d'une nouvelle Quotation
    - _Exigences : 3.1, 3.3_

- [x] 7. Implémenter la logique de détection et d'envoi des relances
  - [x] 7.1 Créer `packages/server/src/worker/relance.ts`
    - Implémenter `traiterRelance(quotation: Quotation, configs: RelayConfig[], templates: EmailTemplate[], smtpConfig: SmtpConfig): Promise<void>`
    - Calculer `numero_prochain = compteur_relances + 1`
    - Si `numero_prochain > 3` → mettre à jour `statut = 'stopped'`
    - Calculer la référence temporelle (`date_derniere_relance ?? date_transmission`)
    - Si délai atteint : substituer template, envoyer email, incrémenter compteur, créer AuditLog(success)
    - Si échec envoi : créer AuditLog(error), conserver `statut = 'pending'`
    - Si template absent : créer AuditLog(error), ignorer
    - _Exigences : 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.1, 5.2, 5.3, 10.3, 10.5_
  - [ ]* 7.2 Écrire le test de propriété pour le compteur — Propriété 3 : Monotonie
    - **Propriété 3 : Monotonie du compteur de relances**
    - **Valide : Exigence 2.5** — `compteur_relances` après traitement >= `compteur_relances` avant traitement
  - [ ]* 7.3 Écrire le test de propriété pour les statuts — Propriété 4 : Exclusivité
    - **Propriété 4 : Exclusivité des statuts**
    - **Valide : Exigences 2.4, 3.1** — une Quotation ne peut pas être simultanément `pending` et `approved` ou `stopped`
  - [ ]* 7.4 Écrire les tests unitaires pour `traiterRelance`
    - Tester le cas `compteur >= 3` → `stopped`
    - Tester le cas délai non atteint → aucun envoi
    - Tester le cas template absent → AuditLog(error)
    - _Exigences : 2.3, 2.4, 5.3_

- [x] 8. Implémenter l'orchestration du cycle complet
  - [x] 8.1 Créer `packages/server/src/worker/cycle.ts`
    - Implémenter `runCycle(): Promise<void>`
    - Charger SmtpConfig, RelayConfigs, EmailTemplates depuis `relance_web`
    - Récupérer cotations BrainOpx — erreur → AuditLog(connexion_error) + return
    - Appeler `syncStatuts`, puis `traiterRelance` pour chaque Quotation pending
    - _Exigences : 1.2, 1.3, 1.4, 4.2, 10.4_
  - [ ]* 8.2 Écrire les tests unitaires pour `runCycle`
    - Tester l'interruption propre en cas d'erreur BrainOpx
    - Tester le traitement séquentiel des cotations
    - _Exigences : 1.3, 1.4_

- [x] 9. Créer le point d'entrée du Worker
  - Créer `packages/server/src/index.ts`
  - Implémenter le scheduler avec `setInterval` basé sur `WORKER_INTERVAL_MINUTES` (défaut 30)
  - Appeler `runCycle()` au démarrage puis à chaque intervalle
  - _Exigences : 1.1_

- [x] 10. Checkpoint — Valider le Worker
  - S'assurer que tous les tests du Worker passent, demander à l'utilisateur si des questions se posent.

- [x] 11. Initialiser le Dashboard Next.js
  - [x] 11.1 Créer `packages/web/src/lib/prisma.ts` — client Prisma `relance_web`
    - Instancier `PrismaClient` avec singleton pattern (dev hot-reload safe)
    - _Exigences : 11.3_
  - [x] 11.2 Créer `packages/web/src/lib/auth.ts`
    - Implémenter `signJwt(payload)` et `verifyJwt(token)` avec `jose` (HS256)
    - Implémenter `hashPassword(pwd)` et `verifyPassword(pwd, hash)` avec `bcryptjs`
    - _Exigences : 9.1, 9.2, 9.6_
  - [x] 11.3 Créer `packages/web/src/lib/validations.ts`
    - Implémenter les schémas de validation Zod pour RelayConfig, EmailTemplate, SmtpConfig
    - _Exigences : 6.3, 6.4, 7.3, 8.1_

- [x] 12. Implémenter l'authentification du Dashboard
  - [x] 12.1 Créer `packages/web/src/actions/auth.ts`
    - Server Action `login(username, password)` : vérifier bcrypt, émettre JWT en cookie httpOnly
    - Server Action `logout()` : supprimer le cookie
    - _Exigences : 9.1, 9.2, 9.3, 9.6_
  - [x] 12.2 Créer le middleware `packages/web/src/middleware.ts`
    - Protéger toutes les routes `/dashboard/*`
    - Vérifier le JWT depuis le cookie, rediriger vers `/login` si absent ou expiré
    - _Exigences : 9.4, 9.5_
  - [x] 12.3 Créer `packages/web/src/app/login/page.tsx`
    - Formulaire de connexion (username, password)
    - Afficher message d'erreur générique en cas d'échec
    - _Exigences : 9.1, 9.3_
  - [ ]* 12.4 Écrire les tests unitaires pour `login`
    - Tester identifiants incorrects → message générique
    - Tester succès → cookie JWT posé
    - _Exigences : 9.1, 9.2, 9.3_

- [x] 13. Implémenter les Server Actions de configuration
  - [x] 13.1 Créer `packages/web/src/actions/relay-config.ts`
    - `getRelayConfigs()`, `upsertRelayConfig(data)` avec validation délai entier positif
    - _Exigences : 6.1, 6.3, 6.4, 6.5_
  - [x] 13.2 Créer `packages/web/src/actions/templates.ts`
    - `getTemplates()`, `upsertTemplate(data)`, `deleteTemplate(id)` avec validation corps non vide
    - _Exigences : 7.1, 7.3, 7.4_
  - [x] 13.3 Créer `packages/web/src/actions/smtp.ts`
    - `getSmtpConfig()`, `updateSmtpConfig(data)` avec test de connexion Nodemailer avant persistance
    - _Exigences : 8.1, 8.2, 8.3, 8.4_
  - [x] 13.4 Créer `packages/web/src/actions/audit.ts`
    - `getAuditLogs(filters)` avec filtres par `type_transport`, `statut`, plage de dates
    - _Exigences : 10.1, 10.2_
  - [ ]* 13.5 Écrire les tests unitaires pour les validations
    - Tester `upsertRelayConfig` avec délai négatif → erreur
    - Tester `upsertTemplate` avec corps vide → erreur
    - _Exigences : 6.3, 6.4, 7.3_

- [x] 14. Implémenter les composants réutilisables
  - [x] 14.1 Créer `packages/web/src/components/ui/StatusBadge.tsx`
    - Badge coloré selon statut (`pending`, `approved`, `stopped`, `success`, `erreur`)
    - _Exigences : 10.1_
  - [x] 14.2 Créer `packages/web/src/components/ui/ConfirmDialog.tsx`
    - Dialog de confirmation générique avec callback `onConfirm`
    - _Exigences : 7.4_
  - [x] 14.3 Créer `packages/web/src/components/forms/TemplateEditor.tsx`
    - Éditeur HTML avec liste des variables disponibles affichée
    - _Exigences : 7.1, 7.2_
  - [x] 14.4 Créer `packages/web/src/components/TransportCard.tsx`
    - Afficher et éditer la config complète d'un type de transport (délais + templates)
    - _Exigences : 6.1, 6.2, 7.1_
  - [x] 14.5 Créer `packages/web/src/components/AuditTable.tsx`
    - Tableau paginé avec colonnes `cotation_id`, `client_email`, `date_envoi`, `type_transport`, `numero_relance`, `statut`, `message_erreur`
    - Filtres par type, statut, plage de dates
    - _Exigences : 10.1, 10.2_

- [ ] 15. Implémenter les pages du Dashboard
  - [x] 15.1 Créer `packages/web/src/app/layout.tsx` et `packages/web/src/app/page.tsx`
    - Redirection racine vers `/dashboard`
    - _Exigences : 9.4_
  - [x] 15.2 Créer `packages/web/src/app/dashboard/layout.tsx`
    - Layout avec navigation entre les sections
    - _Exigences : 12.3_
  - [ ] 15.3 Créer `packages/web/src/app/dashboard/page.tsx`
    - Page d'accueil avec stats globales (nombre de cotations pending, relances envoyées)
    - _Exigences : 10.1_
  - [ ] 15.4 Créer `packages/web/src/app/dashboard/transport/page.tsx`
    - Afficher un `TransportCard` pour chaque type (`Aérien`, `Maritime`, `Route`)
    - Afficher les délais par défaut si aucune config existante (Exigence 6.2)
    - _Exigences : 6.1, 6.2, 7.1_
  - [ ] 15.5 Créer `packages/web/src/app/dashboard/audit/page.tsx`
    - Intégrer `AuditTable` avec les filtres
    - _Exigences : 10.1, 10.2_
  - [ ] 15.6 Créer `packages/web/src/app/dashboard/settings/page.tsx`
    - Formulaire SMTP avec masquage du mot de passe après enregistrement
    - _Exigences : 8.1, 8.2, 8.3, 8.4_

- [ ] 16. Checkpoint final — Valider l'ensemble
  - S'assurer que tous les tests passent et que le build TypeScript est sans erreur, demander à l'utilisateur si des questions se posent.

## Notes

- Les tâches marquées `*` sont optionnelles et peuvent être ignorées pour un MVP rapide
- Chaque tâche référence les exigences spécifiques pour la traçabilité
- Les propriétés 1 à 4 du document de design sont couvertes par les tests de propriétés (tâches 4.2, 4.3, 7.2, 7.3)
- Le Worker accède à `relance_web` uniquement via `packages/server/src/db/web.ts` (lecture seule, sans client Prisma partagé)
