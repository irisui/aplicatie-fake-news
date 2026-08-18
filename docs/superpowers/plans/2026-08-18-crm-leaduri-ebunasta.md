# CRM Leaduri eBunăăsta Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construiește un CRM kanban single-user (Next.js + Supabase) pentru urmărirea leadurilor eBunăăsta, cu drag-drop între 5 coloane de status, notițe istorice per lead, remindere de follow-up pe email, și import CSV.

**Architecture:** Next.js 14+ App Router, Supabase (Postgres + Auth, RLS pe `user_id`), deploy Vercel. Drag-drop client-side cu `@dnd-kit` + update optimist direct în Supabase. Cron zilnic Vercel → rută API → Resend pentru emailuri de reminder.

**Tech Stack:** Next.js 14+ (App Router, TypeScript), Supabase JS client, `@dnd-kit/core` + `@dnd-kit/sortable`, Resend, Tailwind CSS (pentru viteză de UI), Vercel Cron.

## Global Constraints

- Single utilizator, autentificat cu email+parolă (Supabase Auth) — fără multi-tenant.
- RLS activat pe toate tabelele, filtrat pe `user_id`.
- Cele 5 coloane de status sunt fixe: `interesat`, `contactat`, `oferta_trimisa`, `cumparat`, `razgandit`, în această ordine — nu editabile de utilizator în v1.
- Format CSV de import fix: coloanele `nume, email, telefon, companie, status, notes, data_ultimului_contact` (identic cu `leaduri-fictive-test.csv` de la rădăcina repo-ului).
- Fără teste automate în v1 (scop mic, single-user) — verificare manuală la fiecare task.
- Proiectul locuiește în subdirectorul `crm-leaduri/` (Next.js separat, izolat de restul fișierelor din acest folder).
- Explicit în afara scopului v1: editare/reordonare coloane, multi-user, integrare WhatsApp/inbox, export CSV, dashboard statistici.

---

## Task 1: Scaffold Next.js + configurare Supabase manuală

**Files:**
- Create: `crm-leaduri/` (scaffold Next.js complet via `create-next-app`)
- Create: `crm-leaduri/.env.local.example`
- Create: `crm-leaduri/.gitignore` (extinde cu `.env.local`)
- Create: `crm-leaduri/supabase/schema.sql`

**Interfaces:**
- Produces: variabilele de mediu `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — folosite de toate task-urile următoare care ating Supabase.
- Produces: tabelele `leads` și `note` în Supabase, cu RLS — consumate de toate task-urile de date.

- [ ] **Step 1: Scaffold proiectul Next.js**

Run:
```bash
cd "D:\backup 11.04.2023\D\Mentorat Danut\FictiuneMasterNic aplicatia 2"
npx create-next-app@latest crm-leaduri --typescript --tailwind --app --eslint --src-dir --import-alias "@/*" --no-turbopack
```

Când întreabă, acceptă valorile implicite.

- [ ] **Step 2: Instalează dependențele suplimentare**

Run:
```bash
cd crm-leaduri
npm install @supabase/supabase-js @supabase/ssr @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities resend papaparse
npm install -D @types/papaparse
```

- [ ] **Step 3: Creează fișierul de schema SQL**

Create `crm-leaduri/supabase/schema.sql`:

```sql
-- Enum pentru status lead
create type lead_status as enum (
  'interesat',
  'contactat',
  'oferta_trimisa',
  'cumparat',
  'razgandit'
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nume text not null,
  email text,
  telefon text,
  companie text,
  status lead_status not null default 'interesat',
  valoare_deal numeric,
  data_ultim_contact date,
  reminder_data date,
  reminder_trimis boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table note (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  continut text not null,
  created_at timestamptz not null default now()
);

alter table leads enable row level security;
alter table note enable row level security;

create policy "leads_select_own" on leads
  for select using (auth.uid() = user_id);
create policy "leads_insert_own" on leads
  for insert with check (auth.uid() = user_id);
create policy "leads_update_own" on leads
  for update using (auth.uid() = user_id);
create policy "leads_delete_own" on leads
  for delete using (auth.uid() = user_id);

create policy "note_select_own" on note
  for select using (
    exists (select 1 from leads where leads.id = note.lead_id and leads.user_id = auth.uid())
  );
create policy "note_insert_own" on note
  for insert with check (
    exists (select 1 from leads where leads.id = note.lead_id and leads.user_id = auth.uid())
  );
create policy "note_delete_own" on note
  for delete using (
    exists (select 1 from leads where leads.id = note.lead_id and leads.user_id = auth.uid())
  );

create index leads_user_id_idx on leads(user_id);
create index leads_status_idx on leads(status);
create index note_lead_id_idx on note(lead_id);
```

- [ ] **Step 4: Creează `.env.local.example`**

Create `crm-leaduri/.env.local.example`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
CRON_SECRET=
```

- [ ] **Step 5: Verifică `.gitignore` include `.env.local`**

Deschide `crm-leaduri/.gitignore` (generat de `create-next-app`) și confirmă că are linia `.env*.local` — implicit da, `create-next-app` o adaugă automat.

- [ ] **Step 6: PAS MANUAL — creează proiectul Supabase**

Aceasta e acțiunea ta, nu a implementatorului automat:
1. Mergi pe https://supabase.com/dashboard și creează un proiect nou (ex. `crm-leaduri`).
2. În Supabase Dashboard → SQL Editor, rulează conținutul din `crm-leaduri/supabase/schema.sql`.
3. În Supabase Dashboard → Authentication → Providers, confirmă că "Email" e activat.
4. În Supabase Dashboard → Authentication → Users, creează manual un user (email + parolă) — acesta va fi contul tău de login.
5. În Supabase Dashboard → Project Settings → API, copiază `Project URL`, `anon public key`, `service_role key`.
6. Creează `crm-leaduri/.env.local` (copie din `.env.local.example`) și completează cele 3 variabile Supabase.

- [ ] **Step 7: Verifică local că serverul pornește**

Run:
```bash
cd crm-leaduri
npm run dev
```

Expected: serverul pornește pe `http://localhost:3000` fără erori, pagina implicită Next.js se încarcă în browser.

- [ ] **Step 8: Commit**

```bash
git add crm-leaduri/.gitignore crm-leaduri/.env.local.example crm-leaduri/supabase crm-leaduri/package.json crm-leaduri/package-lock.json crm-leaduri/tsconfig.json crm-leaduri/next.config.ts crm-leaduri/tailwind.config.ts crm-leaduri/postcss.config.mjs crm-leaduri/src crm-leaduri/public crm-leaduri/eslint.config.mjs crm-leaduri/README.md
git commit -m "Scaffold Next.js CRM leaduri + schema Supabase"
```

(Notă: `.env.local` NU se adaugă — e ignorat de git.)

---

## Task 2: Client Supabase (browser + server) și tipuri partajate

**Files:**
- Create: `crm-leaduri/src/lib/supabase/client.ts`
- Create: `crm-leaduri/src/lib/supabase/server.ts`
- Create: `crm-leaduri/src/lib/types.ts`
- Create: `crm-leaduri/src/middleware.ts`

**Interfaces:**
- Consumes: env vars din Task 1 (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- Produces: `createClient()` din `client.ts` (browser, folosit în componente client) — signature `createClient(): SupabaseClient`.
- Produces: `createClient()` din `server.ts` (server, folosit în server components/route handlers) — signature `async createClient(): Promise<SupabaseClient>`.
- Produces: tipurile `Lead`, `LeadStatus`, `Note` din `types.ts` — folosite de toate task-urile de UI și API.

- [ ] **Step 1: Creează tipurile partajate**

Create `crm-leaduri/src/lib/types.ts`:

```typescript
export type LeadStatus =
  | "interesat"
  | "contactat"
  | "oferta_trimisa"
  | "cumparat"
  | "razgandit";

export const LEAD_STATUSES: LeadStatus[] = [
  "interesat",
  "contactat",
  "oferta_trimisa",
  "cumparat",
  "razgandit",
];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  interesat: "Interesat",
  contactat: "Contactat",
  oferta_trimisa: "I-am trimis ofertă",
  cumparat: "A cumpărat",
  razgandit: "S-a răzgândit",
};

export interface Lead {
  id: string;
  user_id: string;
  nume: string;
  email: string | null;
  telefon: string | null;
  companie: string | null;
  status: LeadStatus;
  valoare_deal: number | null;
  data_ultim_contact: string | null;
  reminder_data: string | null;
  reminder_trimis: boolean;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  lead_id: string;
  continut: string;
  created_at: string;
}
```

- [ ] **Step 2: Creează clientul Supabase pentru browser**

Create `crm-leaduri/src/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 3: Creează clientul Supabase pentru server**

Create `crm-leaduri/src/lib/supabase/server.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll called from a Server Component — safe to ignore
            // dacă middleware-ul reîmprospătează sesiunea.
          }
        },
      },
    }
  );
}
```

- [ ] **Step 4: Creează middleware-ul de refresh sesiune**

Create `crm-leaduri/src/middleware.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute = request.nextUrl.pathname.startsWith("/login");
  const isApiRoute = request.nextUrl.pathname.startsWith("/api");

  if (!user && !isAuthRoute && !isApiRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/board";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 5: Verifică build-ul trece**

Run:
```bash
cd crm-leaduri
npm run build
```

Expected: build reușește fără erori TypeScript.

- [ ] **Step 6: Commit**

```bash
git add crm-leaduri/src/lib crm-leaduri/src/middleware.ts
git commit -m "Adauga clienti Supabase, tipuri partajate si middleware auth"
```

---

## Task 3: Pagina de login

**Files:**
- Create: `crm-leaduri/src/app/login/page.tsx`
- Create: `crm-leaduri/src/app/login/actions.ts`

**Interfaces:**
- Consumes: `createClient()` din `src/lib/supabase/server.ts` (Task 2).
- Produces: rută `/login` funcțională — consumată de middleware (Task 2, deja scris) pentru redirect.

- [ ] **Step 1: Creează server action de login**

Create `crm-leaduri/src/app/login/actions.ts`:

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/board");
}
```

- [ ] **Step 2: Creează pagina de login**

Create `crm-leaduri/src/app/login/page.tsx`:

```tsx
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <form
        action={login}
        className="w-full max-w-sm space-y-4 rounded-lg border border-gray-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-xl font-semibold text-gray-900">
          CRM Leaduri eBunăăsta
        </h1>

        {error && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            type="email"
            name="email"
            required
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Parolă
          </label>
          <input
            type="password"
            name="password"
            required
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Autentificare
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Testare manuală**

Run:
```bash
cd crm-leaduri
npm run dev
```

Deschide `http://localhost:3000` în browser. Expected: redirect automat la `/login` (middleware). Autentifică-te cu userul creat manual în Task 1 Step 6. Expected: redirect la `/board` (va da 404 până la Task 4 — normal, verificăm doar autentificarea).

- [ ] **Step 4: Commit**

```bash
git add crm-leaduri/src/app/login
git commit -m "Adauga pagina de login cu Supabase Auth"
```

---

## Task 4: Board kanban — layout, coloane, carduri (fără drag-drop încă)

**Files:**
- Create: `crm-leaduri/src/app/board/page.tsx`
- Create: `crm-leaduri/src/app/board/board-client.tsx`
- Create: `crm-leaduri/src/components/lead-card.tsx`

**Interfaces:**
- Consumes: `createClient()` din `src/lib/supabase/server.ts`, tipurile `Lead`, `LeadStatus`, `LEAD_STATUSES`, `LEAD_STATUS_LABELS` din `src/lib/types.ts` (Task 2).
- Produces: componenta `<LeadCard lead={Lead} onClick={() => void} />` — consumată de Task 5 (drag-drop) și Task 7 (drawer).
- Produces: componenta `<BoardClient initialLeads={Lead[]} />` — extinsă de Task 5 cu logica de drag-drop.

- [ ] **Step 1: Creează componenta LeadCard**

Create `crm-leaduri/src/components/lead-card.tsx`:

```tsx
import { Lead } from "@/lib/types";

function isReminderDue(reminderData: string | null): boolean {
  if (!reminderData) return false;
  const today = new Date().toISOString().slice(0, 10);
  return reminderData <= today;
}

export function LeadCard({
  lead,
  onClick,
}: {
  lead: Lead;
  onClick: () => void;
}) {
  const reminderDue = isReminderDue(lead.reminder_data);

  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-md border border-gray-200 bg-white p-3 shadow-sm hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-gray-900">{lead.nume}</p>
        {reminderDue && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            follow-up
          </span>
        )}
      </div>
      {lead.companie && (
        <p className="text-sm text-gray-500">{lead.companie}</p>
      )}
      {lead.valoare_deal != null && (
        <p className="mt-1 text-sm font-medium text-gray-700">
          {lead.valoare_deal.toLocaleString("ro-RO")} RON
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Creează pagina board (server component, fetch inițial)**

Create `crm-leaduri/src/app/board/page.tsx`:

```tsx
import { createClient } from "@/lib/supabase/server";
import { BoardClient } from "./board-client";

export default async function BoardPage() {
  const supabase = await createClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  return <BoardClient initialLeads={leads ?? []} />;
}
```

- [ ] **Step 3: Creează BoardClient (fără drag-drop, doar layout pe coloane)**

Create `crm-leaduri/src/app/board/board-client.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Lead, LEAD_STATUSES, LEAD_STATUS_LABELS, LeadStatus } from "@/lib/types";
import { LeadCard } from "@/components/lead-card";

export function BoardClient({ initialLeads }: { initialLeads: Lead[] }) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const leadsByStatus = (status: LeadStatus) =>
    leads.filter((lead) => lead.status === status);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">
        Pipeline leaduri
      </h1>
      <div className="grid grid-cols-5 gap-4">
        {LEAD_STATUSES.map((status) => (
          <div key={status} className="rounded-lg bg-gray-100 p-3">
            <h2 className="mb-3 text-sm font-semibold text-gray-700">
              {LEAD_STATUS_LABELS[status]} ({leadsByStatus(status).length})
            </h2>
            <div className="space-y-2">
              {leadsByStatus(status).map((lead) => (
                <LeadCard
                  key={lead.id}
                  lead={lead}
                  onClick={() => setSelectedLeadId(lead.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      {selectedLeadId && (
        <p className="mt-4 text-sm text-gray-500">
          Lead selectat: {selectedLeadId} (drawer-ul se adaugă în Task 7)
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Testare manuală**

Insereză manual 2-3 leaduri de test direct din Supabase Dashboard → Table Editor → `leads` (completează `user_id` cu id-ul userului tău din Authentication → Users), cu statusuri diferite.

Run `npm run dev`, autentifică-te, mergi la `/board`. Expected: cele 5 coloane apar, leadurile de test apar în coloana corectă, click pe card afișează id-ul selectat sub board.

- [ ] **Step 5: Commit**

```bash
git add crm-leaduri/src/app/board crm-leaduri/src/components/lead-card.tsx
git commit -m "Adauga board kanban cu 5 coloane si carduri lead (fara drag-drop)"
```

---

## Task 5: Drag-and-drop cu @dnd-kit + update optimist

**Files:**
- Modify: `crm-leaduri/src/app/board/board-client.tsx`
- Create: `crm-leaduri/src/app/board/actions.ts`
- Create: `crm-leaduri/src/components/kanban-column.tsx`

**Interfaces:**
- Consumes: `Lead`, `LeadStatus` din `src/lib/types.ts`; `LeadCard` din Task 4.
- Produces: server action `updateLeadStatus(leadId: string, status: LeadStatus): Promise<{ error: string | null }>` — reutilizabil, dar folosit doar aici în v1.

- [ ] **Step 1: Creează server action pentru update status**

Create `crm-leaduri/src/app/board/actions.ts`:

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { LeadStatus } from "@/lib/types";

export async function updateLeadStatus(
  leadId: string,
  status: LeadStatus
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", leadId);

  return { error: error?.message ?? null };
}
```

- [ ] **Step 2: Creează componenta KanbanColumn (droppable)**

Create `crm-leaduri/src/components/kanban-column.tsx`:

```tsx
"use client";

import { useDroppable } from "@dnd-kit/core";
import { Lead, LeadStatus, LEAD_STATUS_LABELS } from "@/lib/types";
import { LeadCard } from "./lead-card";

export function KanbanColumn({
  status,
  leads,
  onCardClick,
}: {
  status: LeadStatus;
  leads: Lead[];
  onCardClick: (leadId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg p-3 ${isOver ? "bg-blue-50" : "bg-gray-100"}`}
    >
      <h2 className="mb-3 text-sm font-semibold text-gray-700">
        {LEAD_STATUS_LABELS[status]} ({leads.length})
      </h2>
      <div className="space-y-2">
        {leads.map((lead) => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onClick={() => onCardClick(lead.id)}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Fă LeadCard draggable**

Modify `crm-leaduri/src/components/lead-card.tsx` — înlocuiește tot conținutul:

```tsx
import { useDraggable } from "@dnd-kit/core";
import { Lead } from "@/lib/types";

function isReminderDue(reminderData: string | null): boolean {
  if (!reminderData) return false;
  const today = new Date().toISOString().slice(0, 10);
  return reminderData <= today;
}

export function LeadCard({
  lead,
  onClick,
}: {
  lead: Lead;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: lead.id });

  const reminderDue = isReminderDue(lead.reminder_data);

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 10,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={`cursor-pointer rounded-md border border-gray-200 bg-white p-3 shadow-sm hover:shadow-md ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-gray-900">{lead.nume}</p>
        {reminderDue && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            follow-up
          </span>
        )}
      </div>
      {lead.companie && (
        <p className="text-sm text-gray-500">{lead.companie}</p>
      )}
      {lead.valoare_deal != null && (
        <p className="mt-1 text-sm font-medium text-gray-700">
          {lead.valoare_deal.toLocaleString("ro-RO")} RON
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Integrează DndContext în BoardClient cu update optimist**

Modify `crm-leaduri/src/app/board/board-client.tsx` — înlocuiește tot conținutul:

```tsx
"use client";

import { useState } from "react";
import { DndContext, DragEndEvent } from "@dnd-kit/core";
import { Lead, LEAD_STATUSES, LeadStatus } from "@/lib/types";
import { KanbanColumn } from "@/components/kanban-column";
import { updateLeadStatus } from "./actions";

export function BoardClient({ initialLeads }: { initialLeads: Lead[] }) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const leadsByStatus = (status: LeadStatus) =>
    leads.filter((lead) => lead.status === status);

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const leadId = active.id as string;
    const newStatus = over.id as LeadStatus;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStatus) return;

    const previousStatus = lead.status;

    // Update optimist
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
    );

    const { error } = await updateLeadStatus(leadId, newStatus);

    if (error) {
      // Revert
      setLeads((prev) =>
        prev.map((l) =>
          l.id === leadId ? { ...l, status: previousStatus } : l
        )
      );
      setErrorMessage(`Nu am putut muta lead-ul: ${error}`);
      setTimeout(() => setErrorMessage(null), 4000);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">
        Pipeline leaduri
      </h1>

      {errorMessage && (
        <div className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <DndContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-5 gap-4">
          {LEAD_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              leads={leadsByStatus(status)}
              onCardClick={setSelectedLeadId}
            />
          ))}
        </div>
      </DndContext>

      {selectedLeadId && (
        <p className="mt-4 text-sm text-gray-500">
          Lead selectat: {selectedLeadId} (drawer-ul se adaugă în Task 7)
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Testare manuală**

Run `npm run dev`, autentifică-te, mergi la `/board`. Expected: poți trage un card dintr-o coloană în alta, cardul se mută vizual imediat, iar la refresh de pagină rămâne în noua coloană (confirmă persistența în Supabase). Verifică în Supabase Table Editor că `status` s-a actualizat.

Testează și eroarea: oprește temporar internetul sau pune un `user_id` greșit pe un lead direct din Supabase, încearcă să-l muți — expected: cardul revine la coloana inițială și apare mesajul de eroare roșu.

- [ ] **Step 6: Commit**

```bash
git add crm-leaduri/src/app/board crm-leaduri/src/components
git commit -m "Adauga drag-and-drop kanban cu update optimist"
```

---

## Task 6: Adăugare lead manual + ștergere lead

**Files:**
- Modify: `crm-leaduri/src/app/board/actions.ts`
- Modify: `crm-leaduri/src/app/board/board-client.tsx`
- Create: `crm-leaduri/src/components/new-lead-form.tsx`

**Interfaces:**
- Consumes: `Lead` din `src/lib/types.ts`.
- Produces: server action `createLead(formData: FormData): Promise<{ error: string | null; lead: Lead | null }>`.
- Produces: server action `deleteLead(leadId: string): Promise<{ error: string | null }>`.

- [ ] **Step 1: Adaugă server actions pentru create/delete**

Modify `crm-leaduri/src/app/board/actions.ts` — adaugă la final:

```typescript
import { Lead } from "@/lib/types";

export async function createLead(
  formData: FormData
): Promise<{ error: string | null; lead: Lead | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Neautentificat", lead: null };
  }

  const nume = formData.get("nume") as string;
  if (!nume || nume.trim() === "") {
    return { error: "Numele este obligatoriu", lead: null };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert({
      user_id: user.id,
      nume: nume.trim(),
      email: (formData.get("email") as string) || null,
      telefon: (formData.get("telefon") as string) || null,
      companie: (formData.get("companie") as string) || null,
      status: "interesat",
    })
    .select()
    .single();

  return { error: error?.message ?? null, lead: data };
}

export async function deleteLead(
  leadId: string
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await supabase.from("leads").delete().eq("id", leadId);
  return { error: error?.message ?? null };
}
```

- [ ] **Step 2: Creează formularul de lead nou**

Create `crm-leaduri/src/components/new-lead-form.tsx`:

```tsx
"use client";

import { useRef, useState } from "react";
import { Lead } from "@/lib/types";
import { createLead } from "@/app/board/actions";

export function NewLeadForm({ onCreated }: { onCreated: (lead: Lead) => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function handleSubmit(formData: FormData) {
    const result = await createLead(formData);
    if (result.error || !result.lead) {
      setError(result.error ?? "Eroare necunoscută");
      return;
    }
    onCreated(result.lead);
    formRef.current?.reset();
    setError(null);
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mb-4 rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
      >
        + Lead nou
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="mb-4 flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 bg-white p-4"
    >
      {error && <p className="w-full text-sm text-red-700">{error}</p>}
      <div>
        <label className="block text-xs text-gray-600">Nume *</label>
        <input
          name="nume"
          required
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-600">Email</label>
        <input
          name="email"
          type="email"
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-600">Telefon</label>
        <input
          name="telefon"
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-600">Companie</label>
        <input
          name="companie"
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        />
      </div>
      <button
        type="submit"
        className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Salvează
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
      >
        Anulează
      </button>
    </form>
  );
}
```

- [ ] **Step 3: Integrează formularul în BoardClient**

Modify `crm-leaduri/src/app/board/board-client.tsx` — adaugă importul și componenta:

```typescript
import { NewLeadForm } from "@/components/new-lead-form";
```

Și în JSX, imediat după `<h1>...</h1>` și înainte de `{errorMessage && (`:

```tsx
<NewLeadForm onCreated={(lead) => setLeads((prev) => [lead, ...prev])} />
```

- [ ] **Step 4: Testare manuală**

Run `npm run dev`, mergi la `/board`, click "+ Lead nou", completează numele, salvează. Expected: cardul apare imediat în coloana "Interesat" fără refresh. Verifică în Supabase că a fost inserat corect.

- [ ] **Step 5: Commit**

```bash
git add crm-leaduri/src/app/board crm-leaduri/src/components/new-lead-form.tsx
git commit -m "Adauga formular lead nou (create) si server action delete"
```

---

## Task 7: Drawer lateral — detalii lead, editare câmpuri, istoric notițe, ștergere

**Files:**
- Create: `crm-leaduri/src/components/lead-drawer.tsx`
- Modify: `crm-leaduri/src/app/board/board-client.tsx`
- Create: `crm-leaduri/src/app/board/notes-actions.ts`
- Modify: `crm-leaduri/src/app/board/actions.ts`

**Interfaces:**
- Consumes: `Lead`, `Note` din `src/lib/types.ts`; `deleteLead` din Task 6.
- Produces: server action `updateLead(leadId: string, updates: Partial<Lead>): Promise<{ error: string | null }>`.
- Produces: server action `addNote(leadId: string, continut: string): Promise<{ error: string | null; note: Note | null }>`.
- Produces: server action `getNotes(leadId: string): Promise<Note[]>`.

- [ ] **Step 1: Adaugă server action updateLead**

Modify `crm-leaduri/src/app/board/actions.ts` — adaugă la final:

```typescript
export async function updateLead(
  leadId: string,
  updates: Partial<Pick<Lead, "email" | "telefon" | "companie" | "valoare_deal" | "reminder_data">>
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", leadId);

  return { error: error?.message ?? null };
}
```

- [ ] **Step 2: Creează server actions pentru notițe**

Create `crm-leaduri/src/app/board/notes-actions.ts`:

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { Note } from "@/lib/types";

export async function getNotes(leadId: string): Promise<Note[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("note")
    .select("*")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function addNote(
  leadId: string,
  continut: string
): Promise<{ error: string | null; note: Note | null }> {
  if (!continut || continut.trim() === "") {
    return { error: "Notița nu poate fi goală", note: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("note")
    .insert({ lead_id: leadId, continut: continut.trim() })
    .select()
    .single();

  return { error: error?.message ?? null, note: data };
}
```

- [ ] **Step 3: Creează componenta LeadDrawer**

Create `crm-leaduri/src/components/lead-drawer.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Lead, Note } from "@/lib/types";
import { updateLead, deleteLead } from "@/app/board/actions";
import { getNotes, addNote } from "@/app/board/notes-actions";

export function LeadDrawer({
  lead,
  onClose,
  onUpdated,
  onDeleted,
}: {
  lead: Lead;
  onClose: () => void;
  onUpdated: (lead: Lead) => void;
  onDeleted: (leadId: string) => void;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState("");
  const [form, setForm] = useState({
    email: lead.email ?? "",
    telefon: lead.telefon ?? "",
    companie: lead.companie ?? "",
    valoare_deal: lead.valoare_deal?.toString() ?? "",
    reminder_data: lead.reminder_data ?? "",
  });

  useEffect(() => {
    getNotes(lead.id).then(setNotes);
  }, [lead.id]);

  async function handleSaveField() {
    const { error } = await updateLead(lead.id, {
      email: form.email || null,
      telefon: form.telefon || null,
      companie: form.companie || null,
      valoare_deal: form.valoare_deal ? Number(form.valoare_deal) : null,
      reminder_data: form.reminder_data || null,
    });
    if (!error) {
      onUpdated({
        ...lead,
        email: form.email || null,
        telefon: form.telefon || null,
        companie: form.companie || null,
        valoare_deal: form.valoare_deal ? Number(form.valoare_deal) : null,
        reminder_data: form.reminder_data || null,
      });
    }
  }

  async function handleAddNote() {
    if (!newNote.trim()) return;
    const result = await addNote(lead.id, newNote);
    if (result.note) {
      setNotes((prev) => [result.note!, ...prev]);
      setNewNote("");
    }
  }

  async function handleDelete() {
    if (!confirm(`Ștergi lead-ul "${lead.nume}"? Nu poate fi anulat.`)) return;
    const { error } = await deleteLead(lead.id);
    if (!error) {
      onDeleted(lead.id);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex justify-end bg-black/30" onClick={onClose}>
      <div
        className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">{lead.nume}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-600">Email</label>
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={handleSaveField}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600">Telefon</label>
            <input
              value={form.telefon}
              onChange={(e) => setForm({ ...form, telefon: e.target.value })}
              onBlur={handleSaveField}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600">Companie</label>
            <input
              value={form.companie}
              onChange={(e) => setForm({ ...form, companie: e.target.value })}
              onBlur={handleSaveField}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600">Valoare deal (RON)</label>
            <input
              type="number"
              value={form.valoare_deal}
              onChange={(e) => setForm({ ...form, valoare_deal: e.target.value })}
              onBlur={handleSaveField}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600">Reminder follow-up</label>
            <input
              type="date"
              value={form.reminder_data}
              onChange={(e) => setForm({ ...form, reminder_data: e.target.value })}
              onBlur={handleSaveField}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
        </div>

        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Notițe</h3>
          <div className="mb-2 flex gap-2">
            <input
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Adaugă notiță..."
              className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
            />
            <button
              onClick={handleAddNote}
              className="rounded bg-gray-900 px-3 py-1 text-sm text-white hover:bg-gray-800"
            >
              Adaugă
            </button>
          </div>
          <ul className="space-y-2">
            {notes.map((note) => (
              <li key={note.id} className="rounded bg-gray-50 p-2 text-sm">
                <p className="text-gray-800">{note.continut}</p>
                <p className="mt-1 text-xs text-gray-400">
                  {new Date(note.created_at).toLocaleString("ro-RO")}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <button
          onClick={handleDelete}
          className="mt-6 w-full rounded border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
        >
          Șterge lead
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Integrează drawer-ul în BoardClient**

Modify `crm-leaduri/src/app/board/board-client.tsx` — adaugă importul:

```typescript
import { LeadDrawer } from "@/components/lead-drawer";
```

Înlocuiește blocul final:

```tsx
      {selectedLeadId && (
        <p className="mt-4 text-sm text-gray-500">
          Lead selectat: {selectedLeadId} (drawer-ul se adaugă în Task 7)
        </p>
      )}
```

cu:

```tsx
      {selectedLeadId && (
        <LeadDrawer
          lead={leads.find((l) => l.id === selectedLeadId)!}
          onClose={() => setSelectedLeadId(null)}
          onUpdated={(updated) =>
            setLeads((prev) =>
              prev.map((l) => (l.id === updated.id ? updated : l))
            )
          }
          onDeleted={(deletedId) =>
            setLeads((prev) => prev.filter((l) => l.id !== deletedId))
          }
        />
      )}
```

- [ ] **Step 5: Testare manuală**

Run `npm run dev`, click pe un card. Expected: drawer-ul se deschide din dreapta, poți edita email/telefon/companie/valoare/reminder (salvare la blur), adaugi o notiță și apare instant în listă cu timestamp, ștergerea lead-ului cere confirmare și elimină cardul din board.

- [ ] **Step 6: Commit**

```bash
git add crm-leaduri/src/app/board crm-leaduri/src/components/lead-drawer.tsx
git commit -m "Adauga drawer lateral cu editare camp, istoric notite, stergere lead"
```

---

## Task 8: Import CSV

**Files:**
- Create: `crm-leaduri/src/app/import/page.tsx`
- Create: `crm-leaduri/src/app/import/import-client.tsx`
- Create: `crm-leaduri/src/app/import/actions.ts`

**Interfaces:**
- Consumes: `LeadStatus`, `LEAD_STATUSES` din `src/lib/types.ts`.
- Produces: server action `importLeads(rows: ImportRow[]): Promise<{ inserted: number; errors: string[] }>` — folosit doar în această pagină.

- [ ] **Step 1: Creează server action de import**

Create `crm-leaduri/src/app/import/actions.ts`:

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { LeadStatus, LEAD_STATUSES } from "@/lib/types";

export interface ImportRow {
  nume: string;
  email: string;
  telefon: string;
  companie: string;
  status: string;
  notes: string;
  data_ultimului_contact: string;
}

const STATUS_ALIASES: Record<string, LeadStatus> = {
  "interesat": "interesat",
  "contactat": "contactat",
  "i-am trimis oferta": "oferta_trimisa",
  "oferta_trimisa": "oferta_trimisa",
  "a cumparat": "cumparat",
  "cumparat": "cumparat",
  "s-a razgandit": "razgandit",
  "razgandit": "razgandit",
};

function normalizeStatus(raw: string): LeadStatus | null {
  const key = raw.trim().toLowerCase();
  return STATUS_ALIASES[key] ?? null;
}

export async function importLeads(
  rows: ImportRow[]
): Promise<{ inserted: number; errors: string[] }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { inserted: 0, errors: ["Neautentificat"] };
  }

  const errors: string[] = [];
  let inserted = 0;

  for (const [index, row] of rows.entries()) {
    const lineNum = index + 2; // +1 header, +1 index 0-based

    if (!row.nume || row.nume.trim() === "") {
      errors.push(`Linia ${lineNum}: lipsește numele, rând ignorat`);
      continue;
    }

    const status = normalizeStatus(row.status || "interesat");
    if (!status) {
      errors.push(
        `Linia ${lineNum}: status necunoscut "${row.status}", rând ignorat`
      );
      continue;
    }

    const { data: newLead, error: leadError } = await supabase
      .from("leads")
      .insert({
        user_id: user.id,
        nume: row.nume.trim(),
        email: row.email?.trim() || null,
        telefon: row.telefon?.trim() || null,
        companie: row.companie?.trim() || null,
        status,
        data_ultim_contact: row.data_ultimului_contact?.trim() || null,
      })
      .select()
      .single();

    if (leadError || !newLead) {
      errors.push(`Linia ${lineNum}: eroare la inserare — ${leadError?.message}`);
      continue;
    }

    inserted++;

    if (row.notes && row.notes.trim() !== "") {
      const { error: noteError } = await supabase
        .from("note")
        .insert({ lead_id: newLead.id, continut: row.notes.trim() });
      if (noteError) {
        errors.push(
          `Linia ${lineNum}: lead importat, dar notița a eșuat — ${noteError.message}`
        );
      }
    }
  }

  return { inserted, errors };
}
```

- [ ] **Step 2: Creează componenta client de import (parsing CSV + preview)**

Create `crm-leaduri/src/app/import/import-client.tsx`:

```tsx
"use client";

import { useState } from "react";
import Papa from "papaparse";
import { importLeads, ImportRow } from "./actions";

export function ImportClient() {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<{ inserted: number; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<ImportRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setRows(results.data);
        setResult(null);
      },
    });
  }

  async function handleImport() {
    setImporting(true);
    const res = await importLeads(rows);
    setResult(res);
    setImporting(false);
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">Import CSV leaduri</h1>
      <p className="mb-4 text-sm text-gray-600">
        Coloane așteptate: <code>nume, email, telefon, companie, status, notes, data_ultimului_contact</code>
      </p>

      <input type="file" accept=".csv" onChange={handleFileChange} className="mb-4" />

      {rows.length > 0 && !result && (
        <div>
          <p className="mb-2 text-sm text-gray-700">
            {rows.length} rânduri detectate. Previzualizare primele 5:
          </p>
          <div className="mb-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-300">
                  <th className="p-1">Nume</th>
                  <th className="p-1">Email</th>
                  <th className="p-1">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((row, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="p-1">{row.nume}</td>
                    <td className="p-1">{row.email}</td>
                    <td className="p-1">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={handleImport}
            disabled={importing}
            className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {importing ? "Se importă..." : `Importă ${rows.length} leaduri`}
          </button>
        </div>
      )}

      {result && (
        <div className="rounded border border-gray-200 bg-white p-4">
          <p className="font-medium text-green-700">
            {result.inserted} leaduri importate cu succes.
          </p>
          {result.errors.length > 0 && (
            <div className="mt-2">
              <p className="font-medium text-red-700">Erori:</p>
              <ul className="list-inside list-disc text-sm text-red-700">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
          <a href="/board" className="mt-4 inline-block text-sm text-blue-600 underline">
            Mergi la board
          </a>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Creează pagina de import**

Create `crm-leaduri/src/app/import/page.tsx`:

```tsx
import { ImportClient } from "./import-client";

export default function ImportPage() {
  return <ImportClient />;
}
```

- [ ] **Step 4: Testare manuală de acceptanță**

Copiază `leaduri-fictive-test.csv` de la rădăcina repo-ului (creat anterior) undeva accesibil, sau folosește-l direct din calea:
`D:\backup 11.04.2023\D\Mentorat Danut\FictiuneMasterNic aplicatia 2\leaduri-fictive-test.csv`

Run `npm run dev`, mergi la `/import`, încarcă acest CSV. Expected: preview arată 10 rânduri, click "Importă 10 leaduri" → mesaj "10 leaduri importate cu succes", fără erori (statusurile din CSV — "interesat", "contactat", "i-am trimis oferta", "a cumparat", "s-a razgandit" — se mapează corect prin `STATUS_ALIASES`). Mergi la `/board`, confirmă că toate cele 10 leaduri apar în coloanele corecte, iar notele CSV apar în drawer.

- [ ] **Step 5: Commit**

```bash
git add crm-leaduri/src/app/import
git commit -m "Adauga import CSV cu preview si mapare statusuri"
```

---

## Task 9: Link de navigare + email remindere (Resend + Vercel Cron)

**Files:**
- Modify: `crm-leaduri/src/app/board/board-client.tsx`
- Create: `crm-leaduri/src/lib/resend.ts`
- Create: `crm-leaduri/src/app/api/cron/reminders/route.ts`
- Create: `crm-leaduri/vercel.json`

**Interfaces:**
- Consumes: `createClient()` din `src/lib/supabase/server.ts`, env var `RESEND_API_KEY`, `CRON_SECRET`.
- Produces: rută `GET /api/cron/reminders`, protejată prin header `Authorization: Bearer <CRON_SECRET>`.

- [ ] **Step 1: PAS MANUAL — creează cont Resend**

Aceasta e acțiunea ta:
1. Mergi pe https://resend.com și creează un cont (planul gratuit: 3000 emailuri/lună).
2. În Resend Dashboard → API Keys, creează un API key nou.
3. Adaugă în `crm-leaduri/.env.local`: `RESEND_API_KEY=<cheia_ta>`.
4. Generează o valoare aleatoare pentru `CRON_SECRET` (orice string lung random) și adaug-o tot în `.env.local`: `CRON_SECRET=<valoare_random>`.
5. Notă: fără verificare de domeniu propriu în Resend, poți trimite doar către adresa de email cu care te-ai înregistrat pe Resend (limitare cont gratuit nou) — suficient pentru testare personală, deoarece tu ești singurul destinatar al reminderelor.

- [ ] **Step 2: Creează helper-ul Resend**

Create `crm-leaduri/src/lib/resend.ts`:

```typescript
import { Resend } from "resend";

export function getResendClient() {
  return new Resend(process.env.RESEND_API_KEY!);
}

export async function sendReminderEmail(params: {
  to: string;
  leadNume: string;
  leadCompanie: string | null;
}) {
  const resend = getResendClient();

  await resend.emails.send({
    from: "CRM Leaduri <onboarding@resend.dev>",
    to: params.to,
    subject: `Follow-up azi: ${params.leadNume}`,
    text: `Ai un follow-up programat azi pentru lead-ul ${params.leadNume}${
      params.leadCompanie ? ` (${params.leadCompanie})` : ""
    }.`,
  });
}
```

- [ ] **Step 3: Creează ruta cron**

Create `crm-leaduri/src/app/api/cron/reminders/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendReminderEmail } from "@/lib/resend";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const today = new Date().toISOString().slice(0, 10);

  const { data: dueLeads, error } = await supabase
    .from("leads")
    .select("id, nume, companie, user_id")
    .lte("reminder_data", today)
    .eq("reminder_trimis", false);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let sent = 0;
  const failures: string[] = [];

  for (const lead of dueLeads ?? []) {
    const { data: userData } = await supabase.auth.admin.getUserById(
      lead.user_id
    );
    const email = userData?.user?.email;

    if (!email) {
      failures.push(`Lead ${lead.id}: user fara email`);
      continue;
    }

    try {
      await sendReminderEmail({
        to: email,
        leadNume: lead.nume,
        leadCompanie: lead.companie,
      });

      await supabase
        .from("leads")
        .update({ reminder_trimis: true })
        .eq("id", lead.id);

      sent++;
    } catch (err) {
      failures.push(`Lead ${lead.id}: ${(err as Error).message}`);
    }
  }

  return NextResponse.json({ sent, failures });
}
```

- [ ] **Step 4: Configurează Vercel Cron**

Create `crm-leaduri/vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/reminders",
      "schedule": "0 7 * * *"
    }
  ]
}
```

Notă: Vercel Cron apelează automat ruta cu un header intern; pentru a păstra protecția `CRON_SECRET`, va trebui configurat `CRON_SECRET` și în Vercel Project Settings → Environment Variables după deploy (Task 10), iar Vercel adaugă automat headerul `Authorization` corect pentru cron jobs proprii.

- [ ] **Step 5: Adaugă link de navigare către /import din board**

Modify `crm-leaduri/src/app/board/board-client.tsx` — imediat după `<h1>Pipeline leaduri</h1>`, adaugă:

```tsx
<a href="/import" className="mb-4 inline-block text-sm text-blue-600 underline">
  Import CSV
</a>
```

- [ ] **Step 6: Testare manuală locală a cron-ului**

Setează manual `reminder_data` la data de azi pe un lead de test (din Supabase Table Editor sau din drawer). Asigură-te că userul tău Supabase are un email valid la care ai acces.

Run `npm run dev`, apoi într-un terminal separat:

```bash
curl -H "Authorization: Bearer <CRON_SECRET din .env.local>" http://localhost:3000/api/cron/reminders
```

Expected: răspuns JSON `{"sent":1,"failures":[]}`, primești emailul pe adresa ta (verifică și Spam), iar `reminder_trimis` devine `true` pe leadul respectiv în Supabase. Rulează din nou comanda — expected: `{"sent":0,"failures":[]}` (nu retrimite).

- [ ] **Step 7: Commit**

```bash
git add crm-leaduri/src/lib/resend.ts crm-leaduri/src/app/api crm-leaduri/vercel.json crm-leaduri/src/app/board/board-client.tsx
git commit -m "Adauga cron remindere email prin Resend si link import din board"
```

---

## Task 10: Deploy pe Vercel

**Files:**
- Nu creează fișiere noi de cod — doar configurare externă.

**Interfaces:**
- Consumes: toate env vars din `.env.local` (Task 1, 9).

- [ ] **Step 1: PAS MANUAL — push pe GitHub (dacă nu există deja remote pentru acest subproiect)**

Dacă `crm-leaduri/` face parte din același repo git ca `FictiuneMasterNic aplicatia 2` (verificat la Task 1 — da, e commit-uit în același repo), un simplu `git push` de pe branch-ul curent e suficient — nu e nevoie de un repo separat.

Run:
```bash
cd "D:\backup 11.04.2023\D\Mentorat Danut\FictiuneMasterNic aplicatia 2"
git push
```

- [ ] **Step 2: PAS MANUAL — importă proiectul în Vercel**

1. Mergi pe https://vercel.com/new și importă repo-ul GitHub al acestui proiect.
2. La configurarea proiectului, setează **Root Directory** la `crm-leaduri` (esențial — altfel Vercel încearcă să facă build pe rădăcina repo-ului, care nu e proiect Next.js).
3. Adaugă variabilele de mediu în Vercel Project Settings → Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CRON_SECRET` — aceleași valori din `.env.local`.
4. Click Deploy.

- [ ] **Step 3: Verificare finală pe URL-ul live**

Deschide URL-ul dat de Vercel după deploy. Expected: redirect la `/login`, autentificare funcțională, board-ul se încarcă cu leadurile existente, drag-drop funcționează, import CSV funcționează.

Verifică în Vercel Dashboard → proiect → Settings → Cron Jobs că job-ul `/api/cron/reminders` apare programat.

- [ ] **Step 4: Notează URL-ul final**

Nu necesită commit de cod — doar confirmă manual că aplicația e live și accesibilă doar cu contul tău.

---

## Self-Review Notes

- **Acoperire spec:** autentificare (Task 3), board 5 coloane (Task 4), drag-drop + update optimist (Task 5), CRUD lead (Task 6-7), notițe istoric (Task 7), remindere email (Task 9), import CSV format fix (Task 8), deploy Vercel (Task 10), schema DB + RLS (Task 1) — toate secțiunile spec-ului au task corespunzător.
- **Fără placeholder-uri:** fiecare step conține cod complet, fără "TODO" sau referințe vagi.
- **Consistență tipuri:** `Lead`, `LeadStatus`, `Note` definite o singură dată în Task 2 și reutilizate identic în toate task-urile ulterioare; semnăturile server actions (`updateLeadStatus`, `createLead`, `deleteLead`, `updateLead`, `addNote`, `getNotes`, `importLeads`) sunt consistente între task-ul care le definește și cel care le consumă.
