# CRM leaduri eBunăăsta — Design

**Data:** 2026-08-18
**Status:** Aprobat, gata pentru plan de implementare

## Context și scop

Unealtă personală (single-user) pentru gestionarea leadurilor și dealurilor pentru
aplicația eBunăăsta. Înlocuiește urmărirea leadurilor din inbox/WhatsApp/Google Sheets
cu un board kanban vizual, notițe istorice per contact, remindere de follow-up pe email
și import CSV al leadurilor existente.

Nu este material didactic pentru cursanți — e uneltea de lucru a utilizatorului pentru
propriul pipeline de vânzări.

## Utilizatori

Un singur utilizator (proprietarul), autentificat cu email + parolă (Supabase Auth).
Nu există multi-tenant, dar RLS e activat pe `user_id` ca practică sănătoasă implicită.

## Arhitectură

- **Frontend:** Next.js 14+ (App Router), consistent cu pattern-ul din ebunasta /
  nic-copywriting (`src/app/(dashboard)/...`, `src/lib/supabase`).
- **Backend/DB:** Supabase (Postgres + Auth), RLS activat.
- **Deploy:** Vercel.
- **Email remindere:** Resend, declanșat printr-un Vercel Cron zilnic
  (`/api/cron/reminders`).
- **Drag-and-drop kanban:** client-side cu `@dnd-kit`, update optimist direct în
  Supabase pe câmpul `status`, cu rollback vizual + toast de eroare dacă update-ul
  eșuează server-side. Ales în locul unei variante cu server actions + revalidare
  completă a board-ului, pentru UX fluid la volumul mic de leaduri (10-50) al unui
  singur utilizator.

## Schema bazei de date

### `leads`

| coloană | tip | note |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid FK → auth.users | filtrare RLS |
| `nume` | text, required | |
| `email` | text, nullable | |
| `telefon` | text, nullable | |
| `companie` | text, nullable | |
| `status` | enum | `interesat`, `contactat`, `oferta_trimisa`, `cumparat`, `razgandit` — cele 5 coloane fixe ale board-ului, în această ordine |
| `valoare_deal` | numeric, nullable | RON |
| `data_ultim_contact` | date, nullable | |
| `reminder_data` | date, nullable | data de follow-up |
| `reminder_trimis` | boolean, default false | evită retrimiterea emailului de reminder |
| `created_at`, `updated_at` | timestamptz | |

### `note`

| coloană | tip | note |
|---|---|---|
| `id` | uuid PK | |
| `lead_id` | uuid FK → leads, cascade delete | |
| `continut` | text | |
| `created_at` | timestamptz | |

RLS: `leads` filtrat direct pe `user_id`; `note` filtrat prin join către
`leads.user_id`.

Cele 5 coloane ale board-ului sunt fixe pentru v1 (nu editabile de utilizator).

## Componente UI și flux

- **`/login`** — email + parolă (Supabase Auth). Redirect la `/board` dacă
  autentificat.
- **`/board`** — pagina principală. 5 coloane kanban (ordinea enum-ului `status`).
  Fiecare card afișează nume, companie, valoare deal, badge dacă reminder e scadent
  sau depășit. Drag-drop între coloane cu `@dnd-kit`, update optimist al `status`.
- **Drawer lateral (click pe card)** — detalii complete, câmpuri editabile (email,
  telefon, companie, valoare_deal, reminder_data), istoric notițe (listă
  cronologică + input pentru notiță nouă), buton ștergere lead.
- **`/import`** — upload CSV cu format fix (coloanele: `nume, email, telefon,
  companie, status, notes, data_ultimului_contact` — identic cu fișierul
  `leaduri-fictive-test.csv` deja generat). Preview primele rânduri înainte de
  confirmare. Inserare bulk în `leads`; câmpul `notes` din CSV devine prima
  notiță în tabela `note` pentru fiecare lead importat.
- **`/api/cron/reminders`** — rută API declanșată zilnic de Vercel Cron. Selectează
  leaduri cu `reminder_data <= azi AND reminder_trimis = false`, trimite email prin
  Resend, marchează `reminder_trimis = true`.

## Gestionare erori

- Import CSV: rânduri invalide (ex. lipsă `nume`) sunt raportate în UI ca listă de
  erori, fără să blocheze inserarea rândurilor valide.
- Update optimist (drag-drop) eșuat: revert vizual la coloana anterioară + toast de
  eroare.
- Cron reminder: eșecul trimiterii unui email individual nu oprește procesarea
  restului listei; erorile sunt logate.

## Testare

- Testare manuală folosind `leaduri-fictive-test.csv` (10 leaduri, deja generat),
  inclusiv un test de acceptanță de import real al acestui fișier.
- Fără teste automate în v1, dat fiind scopul mic și single-user. Pot fi adăugate
  ulterior pe funcțiile pure (parsing CSV, calcul remindere scadente) dacă
  aplicația crește.

## În afara scopului (v1)

- Editarea/reordonarea coloanelor board-ului.
- Multi-user / echipă / permisiuni.
- Integrare directă cu WhatsApp sau inbox email.
- Export CSV.
- Statistici sau dashboard de conversie pe pipeline.
