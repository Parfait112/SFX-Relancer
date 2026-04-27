# Document de Design

## Vue d'ensemble

`client-relance-app` est un monorepo pnpm composé de deux packages :
- `packages/server` : worker Node.js/TypeScript qui s'exécute périodiquement
- `packages/web` : dashboard Next.js pour l'administration

Trois connexions SQL Server :
- `relance_web` : BD du dashboard (users, templates, config, logs)
- `relance_worker` : BD du worker (suivi des cotations)
- `BopxFMT` : BD principale BrainOpx, lecture seule (user: `prisma_user`)

---

## Structure du monorepo

```
client-relance-app/
├── package.json
├── pnpm-workspace.yaml
├── packages/
│   ├── server/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── prisma/schema.prisma
│   │   └── src/
│   │       ├── index.ts
│   │       ├── db/
│   │       │   ├── prisma.ts
│   │       │   ├── brainopx.ts
│   │       │   └── web.ts
│   │       ├── worker/
│   │       │   ├── cycle.ts
│   │       │   ├── sync.ts
│   │       │   ├── relance.ts
│   │       │   └── template.ts
│   │       └── mailer/
│   │           └── send.ts
│   └── web/
│       ├── package.json
│       ├── tsconfig.json
│       ├── prisma/schema.prisma
│       └── src/
│           ├── app/
│           │   ├── layout.tsx
│           │   ├── page.tsx
│           │   ├── login/page.tsx
│           │   └── dashboard/
│           │       ├── layout.tsx
│           │       ├── page.tsx
│           │       ├── transport/page.tsx
│           │       ├── audit/page.tsx
│           │       └── settings/page.tsx
│           ├── lib/
│           │   ├── prisma.ts
│           │   ├── auth.ts
│           │   └── validations.ts
│           ├── components/
│           │   ├── ui/
│           │   └── forms/
│           └── actions/
│               ├── auth.ts
│               ├── relay-config.ts
│               ├── templates.ts
│               ├── smtp.ts
│               └── audit.ts
```

---

## Schémas de base de données

### BD relance_web (packages/web)

```prisma
model User {
  id            Int      @id @default(autoincrement())
  username      String   @unique
  password_hash String
  created_at    DateTime @default(now())
}

model SmtpConfig {
  id               Int      @id @default(autoincrement())
  email_expediteur String
  password         String
  host             String   @default("smtp.office365.com")
  port             Int      @default(587)
  updated_at       DateTime @updatedAt
}

model RelayConfig {
  id             Int      @id @default(autoincrement())
  type_transport String
  numero_relance Int
  delai_heures   Int
  updated_at     DateTime @updatedAt

  @@unique([type_transport, numero_relance])
}

model EmailTemplate {
  id             Int      @id @default(autoincrement())
  type_transport String
  numero_relance Int
  sujet          String
  corps_html     String   @db.Text
  created_at     DateTime @default(now())
  updated_at     DateTime @updatedAt

  @@unique([type_transport, numero_relance])
}

model AuditLog {
  id             Int      @id @default(autoincrement())
  cotation_id    String
  client_email   String
  date_envoi     DateTime @default(now())
  type_transport String
  numero_relance Int
  statut         String
  message_erreur String?  @db.Text
}
```

### BD relance_worker (packages/server)

```prisma
model Quotation {
  id                    Int       @id @default(autoincrement())
  cotation_id           String    @unique
  code_client           String
  email_client          String
  type_transport        String
  date_transmission     DateTime
  statut                String    @default("pending")
  compteur_relances     Int       @default(0)
  date_derniere_relance DateTime?
  created_at            DateTime  @default(now())
  updated_at            DateTime  @updatedAt
}
```

---

## Architecture du Worker

### Cycle d'exécution (cycle.ts)

```
1. Charger SmtpConfig depuis relance_web
2. Récupérer cotations BopxFMT (Date Transmission NOT NULL + Etape = 'AWAITING CUSTOMER FEEDBACK')
   └─ erreur → AuditLog(connexion_error) → fin cycle
3. Synchroniser statuts
   └─ Quotation{pending} absente de BrainOpx → statut = 'approved'
4. Détecter nouvelles cotations
   └─ cotation BrainOpx absente de relance_worker → créer Quotation{pending, compteur=0}
5. Traiter les relances
   └─ Pour chaque Quotation{pending} → calculer délai → envoyer si seuil atteint
```

### Logique de relance (relance.ts)

Pour chaque cotation `pending` :
1. `numero_prochain = compteur_relances + 1`
2. Si `numero_prochain > 3` → statut = `stopped`
3. Charger `RelayConfig(type_transport, numero_prochain)`
4. Référence = `date_derniere_relance ?? date_transmission`
5. Si `now - référence >= delai_heures` :
   - Charger `EmailTemplate(type_transport, numero_prochain)`
   - Substituer variables → envoyer
   - Succès → `compteur++`, `date_derniere_relance = now`, AuditLog(success)
   - Échec → AuditLog(error), statut reste `pending`

### Moteur de templates (template.ts)

Variables : `{{nom_client}}`, `{{numero_cotation}}`, `{{date_transmission}}`, `{{type_transport}}`, `{{numero_relance}}`

Substitution par regex globale — idempotente et confluente.

---

## Architecture du Dashboard

### Authentification

- `POST /api/auth/login` → bcrypt verify → JWT signé HS256 en cookie httpOnly
- Middleware Next.js protège toutes les routes `/dashboard/*`
- Expiration via `JWT_EXPIRES_IN`

### Pages

| Route | Description |
|-------|-------------|
| `/login` | Formulaire de connexion |
| `/dashboard` | Stats globales |
| `/dashboard/transport` | Config délais + templates par transport |
| `/dashboard/audit` | Logs filtrables |
| `/dashboard/settings` | Config SMTP |

### Composants réutilisables

- `TransportCard` : config complète d'un type de transport
- `TemplateEditor` : éditeur HTML + liste variables
- `AuditTable` : tableau paginé avec filtres
- `StatusBadge` : badge coloré statut
- `ConfirmDialog` : confirmation avant suppression

---

## Variables d'environnement

### packages/server

```env
DATABASE_URL_WORKER=sqlserver://...
DATABASE_URL_WEB=sqlserver://...
BRAINOPX_SERVER=
BRAINOPX_DATABASE=
BRAINOPX_USER=
BRAINOPX_PASSWORD=
WORKER_INTERVAL_MINUTES=30
```

### packages/web

```env
DATABASE_URL=sqlserver://...
JWT_SECRET=
JWT_EXPIRES_IN=8h
```

---

## Propriétés de correction

1. **Idempotence du Template_Engine** : substituer deux fois les mêmes variables sur le même template produit le même résultat.
2. **Confluence** : l'ordre d'application des substitutions ne change pas le résultat final.
3. **Monotonie du compteur** : `compteur_relances` ne peut qu'augmenter ou rester stable, jamais décroître.
4. **Exclusivité des statuts** : une cotation ne peut pas être à la fois `pending` et `approved` ou `stopped`.
