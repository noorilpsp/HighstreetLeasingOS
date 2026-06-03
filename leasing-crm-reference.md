# Mall Leasing CRM — Reference Document
> Single source of truth for all Cursor sessions, schema decisions, and feature work.
> Every screen, schema, and component decision references this file.
> Last updated: June 2026 — v0 phase complete, backend phase starting.

---

## 1. Product Identity

**What this is:** An internal leasing workspace for a single mall's leasing team.
**What this is not:** A SaaS product, an enterprise PMS, or a Salesforce replacement.
**Team size:** 4–6 leasing managers and executives.
**Primary language:** English (UI), with Arabic names and content in data fields.

**Stack:**
- Frontend: Next.js (App Router), TailwindCSS, shadcn/ui, DM Sans font
- Database: Supabase (PostgreSQL)
- ORM: Drizzle
- Auth: Supabase Auth
- Storage: Supabase Storage (documents)
- Deployment: Vercel

---

## 2. The Successful Week

> This paragraph is the north star. Every feature request is tested against it.

A leasing manager starts the day knowing which units need attention, which tenant conversations are active, and which meetings are coming up. They can open any unit and immediately understand its status, lease history, active negotiations, and upcoming milestones. They never search through emails, spreadsheets, or shared folders to answer a question. Follow-ups are visible. Lease expiries are surfaced early. Management can see the state of the pipeline without requesting a manual report.

---

## 3. Navigation Structure

Seven top-level items in sidebar.

| Item | Route | Purpose |
|---|---|---|
| **Dashboard** | /dashboard | Daily situational awareness |
| **Opportunities** | /opportunities | Active deal pipeline |
| **Units** | /units | Asset-centric view of the mall |
| **Leases** | /leases | Signed commercial reality / rent roll |
| **Calendar** | /calendar | Meetings, site visits, follow-ups, expiry reminders |
| **Tasks** | /tasks | Follow-ups and to-dos |
| **Tenants** | /tenants | Company and contact records |

**Mobile bottom tab bar (5 items):**
1. Dashboard
2. Opportunities
3. Units
4. Tenants
5. More → (Calendar, Leases, Tasks)

Secondary items accessible from within records only:
- Activities (timeline within each record)
- Documents (attached to Opportunities, Leases, Tenants, Units)
- Forms accessible at /forms (dev/preview only)

---

## 4. Pipeline Stages (Final — Updated from v0 build)

**Opportunity stages (8 + 2 terminal states):**

| Stage | Color | Description |
|---|---|---|
| Inquiry | gray #9ca3af | Anyone who expressed interest, unfiltered |
| Qualified | indigo #6366f1 | Internal decision to pursue |
| Site Visit | sky #0ea5e9 | Physical walkthrough scheduled or completed |
| Proposal | amber #f59e0b | Proposal document delivered |
| Negotiation | orange #f97316 | Active commercial negotiation |
| LOI | teal #0d9488 | Letter of Intent being drafted or signed |
| Legal | purple #8b5cf6 | Full lease document in legal review |
| Signed | green #16a34a | Lease executed |
| Lost | red #ef4444 | Terminal — deal killed |
| On Hold | — | Flag, not a stage — deal paused |

**Stage transition triggers:**

| Move | Trigger |
|---|---|
| Inquiry → Qualified | Internal decision: tenant fits the mix |
| Qualified → Site Visit | Walkthrough scheduled or completed |
| Site Visit → Proposal | Tenant confirmed interest post-visit |
| Proposal → Negotiation | Tenant responded with counter-terms |
| Negotiation → LOI | Commercial terms agreed in principle |
| LOI → Legal | LOI signed by both parties |
| Legal → Signed | Full lease executed |
| Any → Lost | Deal killed for any reason |
| Any → On Hold | Explicit decision to pause |

**Sub-statuses (stored in DB, shown in column headers on Kanban):**

Inquiry: `new` · `contacted` · `in_review`
Qualified: `requirements_gathering` · `meeting_scheduled` · `meeting_completed` · `waiting_response`
All other stages: no sub-statuses for V1

---

## 5. Core Entities & Minimum Required Fields

### Zone
| Field | Type | Required |
|---|---|---|
| name | text | ✓ |
| floor | text | |
| description | text | |

### Unit
| Field | Type | Required |
|---|---|---|
| unit_number | text | ✓ |
| zone_id | relation | ✓ |
| area_sqm | number | |
| floor | text | |
| status | enum | ✓ |
| notes | text | |

**Unit status values:** `vacant` · `occupied` · `under_negotiation` · `under_fitout` · `reserved`

### Brand
| Field | Type | Required |
|---|---|---|
| name | text | ✓ |
| category | text | |
| tenant_id | relation | | *(nullable)*|

**Note:** Brand and Tenant are separate entities for franchise groups. Most records will have Brand = Tenant. Expose simply in UI.

### Tenant
| Field | Type | Required |
|---|---|---|
| name | text | ✓ |
| trade_name | text | |
| category | text | |
| sub_category | text | |
| nationality | text | |
| tax_id | text | |
| cr_number | text | |
| website | text | |
| notes | text | |

### Contact
| Field | Type | Required |
|---|---|---|
| name | text | ✓ |
| tenant_id | relation | ✓ |
| role | enum | |
| phone | text | |
| email | text | |
| is_primary | boolean | |

**Contact role values:** `decision_maker` · `legal` · `finance` · `operations` · `other`

### Opportunity
| Field | Type | Required |
|---|---|---|
| title | text | ✓ |
| tenant_id | relation | |
| stage | enum | ✓ |
| type | enum | |
| priority | text | |
| assigned_to | relation | |
| source | text | |
| expected_close_date | date | |
| loss_reason | text | |
| sub_status | text | |
| days_in_stage | integer | |
| stage_changed_at | timestamp | |
| notes | text | |

**Opportunity type values:** `new` · `renewal` · `expansion` · `relocation`

**Loss reasons:** `Rent too high` · `Wrong location` · `Chose competitor mall` · `Expansion cancelled` · `Brand rejected internally` · `No response` · `Other`

**Unit relationship:** via `OpportunityUnit` junction table with `status` field (`active` · `on_hold` · `rejected`) and `is_primary` boolean. Soft rule: warn when second opportunity for same unit reaches active negotiation.

### OpportunityTerms
One record per negotiation round. Never overwrite — always append a new version.

| Field | Type | Required |
|---|---|---|
| opportunity_id | relation | ✓ |
| version | number | ✓ |
| asking_rent | number | |
| proposed_rent | number | |
| lease_term_months | number | |
| rent_free_months | number | |
| fitout_contribution | number | |
| service_charge | number | |
| escalation_pct | number | |
| notes | text | |
| created_by | relation | |
| created_at | timestamp | ✓ |

### Lease
| Field | Type | Required |
|---|---|---|
| unit_id | relation | ✓ |
| tenant_id | relation | ✓ |
| start_date | date | ✓ |
| end_date | date | ✓ |
| commencement_date | date | |
| rent_commencement_date | date | |
| status | enum | ✓ |
| opportunity_id | relation | |
| notes | text | |

**Lease status values:** `active` · `expired` · `terminated` · `pending_commencement`

### LeaseTerm
Structured rent schedule. One record per period.

| Field | Type | Required |
|---|---|---|
| lease_id | relation | ✓ |
| period_label | text | |
| rent_per_sqm | number | |
| monthly_rent | number | |
| start_date | date | |
| end_date | date | |

**Note:** Simple leases use one LeaseTerm record. Structure supports multi-year escalation schedules without requiring them.

### Activity
| Field | Type | Required |
|---|---|---|
| type | enum | ✓ |
| title | text | ✓ |
| body | text | |
| linked_tenant_id | relation | |
| linked_opportunity_id | relation | |
| linked_unit_id | relation | |
| linked_lease_id | relation | |
| created_by | relation | ✓ |
| occurred_at | timestamp | ✓ |

**Activity types:** `call` · `meeting` · `site_visit` · `email` · `note`

### Task
| Field | Type | Required |
|---|---|---|
| title | text | ✓ |
| due_date | date | |
| assigned_to | relation | |
| linked_opportunity_id | relation | |
| linked_tenant_id | relation | |
| linked_unit_id | relation | |
| status | enum | ✓ |
| priority | enum | |
| notes | text | |
| created_by | relation | |

**Task status:** `open` · `in_progress` · `done`
**Task priority:** `low` · `medium` · `high`

### Event (Calendar)
| Field | Type | Required |
|---|---|---|
| title | text | ✓ |
| start_time | datetime | ✓ |
| end_time | datetime | |
| type | enum | |
| linked_tenant_id | relation | |
| linked_opportunity_id | relation | |
| linked_unit_id | relation | |
| linked_contact_id | relation | |
| notes | text | |
| created_by | relation | ✓ |

**Event types:** `meeting` · `site_visit` · `call` · `follow_up` · `internal_review` · `lease_expiry_reminder`

### Document
| Field | Type | Required |
|---|---|---|
| name | text | ✓ |
| type | enum | |
| file_url | text | ✓ |
| version | number | |
| linked_opportunity_id | relation | |
| linked_lease_id | relation | |
| linked_tenant_id | relation | |
| linked_unit_id | relation | |
| uploaded_by | relation | ✓ |
| uploaded_at | timestamp | ✓ |

**Document types:** `proposal` · `loi` · `lease_draft` · `signed_lease` · `floor_plan` · `tenant_submission` · `other`

### AuditLog
Append-only. No cascading deletes.

| Field | Type |
|---|---|
| entity_type | text |
| entity_id | uuid |
| action | text |
| old_value | jsonb |
| new_value | jsonb |
| user_id | relation |
| timestamp | timestamp |

---

## 6. Key Relationships

```
Zone
 └─ Unit
      ├─ OpportunityUnit (junction) ──► Opportunity
      │                                    └─ OpportunityTerms (versioned)
      ├─ Lease ──► Tenant
      │    └─ LeaseTerm
      ├─ Documents
      └─ Activities / Events

Tenant
 ├─ Contacts
 ├─ Brands
 ├─ Opportunities
 ├─ Leases
 ├─ Activities
 └─ Documents

Opportunity
 ├─ OpportunityTerms (v1, v2, v3...)
 ├─ OpportunityUnits (with status per unit)
 ├─ Activities
 ├─ Tasks
 └─ Documents
```

---

## 7. The Three Workspaces

| Workspace | Primary Object | Key Question |
|---|---|---|
| **Opportunity Workspace** | Opportunity | What deals am I working on and what's next? |
| **Unit Workspace** | Unit | What is happening with this space right now? |
| **Lease Workspace** | Lease | What was signed and what are the commercial terms? |

---

## 8. Minimum Viable Records

The system must be useful with incomplete data.

| Entity | Required to create |
|---|---|
| Opportunity | Title OR (Tenant + Unit) |
| Tenant | Name |
| Contact | Name |
| Unit | Unit number + Zone |
| Lease | Unit + Tenant + Start date + End date |
| Event | Title + Date |
| Task | Title |
| Activity | Type + Title |

---

## 9. Mobile Design Decisions

**Mobile usage:** Full workflow — not read-only.

| Screen | Desktop | Mobile |
|---|---|---|
| Dashboard | 4-column card grid | Single column stacked |
| Opportunities | Kanban board | Vertical list grouped by stage |
| Units | Card grid (3 col) | Card list full width |
| Tenant profile | Two-column tabbed | Single column tabbed |
| Unit detail | Two-column | Single column tabbed |
| Opportunity detail | Main + right sidebar | Single column, terms below |
| Calendar | Month grid + list panel | List view only |
| Leases | Data table | Card list |
| Forms | Side drawer 480px | Full screen sheet |
| Tasks | Grouped list | Grouped list full width |

**Breakpoints:** Mobile < 768px · Tablet 768–1024px · Desktop 1024px+
**Touch targets:** 44px minimum on all interactive elements.

---

## 10. Visual Design (Confirmed in v0)

- **Font:** DM Sans (Google Fonts)
- **Sidebar:** gray-950 dark, 240px wide
- **Content area:** gray-50 background
- **Accent color:** #3b6ef0 (slate-blue) — confirmed
- **Border radius:** rounded-xl on cards
- **Card style:** white bg, border border-gray-200, shadow-sm, p-5
- **Status colors:**
  - Green #16a34a — active, signed, occupied
  - Amber #f59e0b — warning, in progress, expiring
  - Red #ef4444 — expired, lost, overdue, critical
  - Gray #9ca3af — inactive, neutral
- **Stage colors:** see Section 4

**Lease expiry color thresholds (confirmed):**
- Red: < 60 days
- Amber: 60–180 days
- Gray: > 180 days

**Days in stage color thresholds (confirmed):**
- Green: < 14 days
- Amber: 14–30 days
- Red: > 30 days

---

## 11. The One Report That Matters Most

**The Rent Roll** — every unit, its current tenant, lease start/end, monthly rent, and status.

Every financial field on LeaseTerm must be a typed number, never free text.

Secondary reports:
- Pipeline by stage (weighted by proposed rent × lease term)
- Lease expiries in the next 60 / 90 / 180 days
- Vacancy list with area and zone
- Renewal urgency list (renewals expiring < 120 days with no active renewal opportunity)

---

## 12. Source of Truth Decision

**This system is the source of truth for all leasing data.**
The painful spreadsheet being replaced is the **negotiation pipeline workbook**.

---

## 13. Scope Boundaries

**In scope for V1:**
- All 7 navigation modules
- Opportunity pipeline with versioned terms
- Unit and lease records with lease history
- Tenant and contact management
- Calendar and tasks
- Document attachments (Supabase Storage)
- Audit log on key entities
- Rent roll report
- Renewal urgency alerts

**Explicitly out of scope for V1:**
- Email/Outlook sync
- Renewal pipeline (separate from opportunity pipeline)
- Approval workflow engine
- Mobile app (responsive web only)
- Arabic RTL UI (data fields accept Arabic, UI is LTR)
- Accounting or ERP integration
- Unit floor plan viewer

---

## 14. Backend Session Plan

| Session | Goal |
|---|---|
| **Session 1** | Drizzle schema, Supabase setup, seed data |
| **Session 2** | Units pages wired to real data |
| **Session 3** | Opportunities Kanban wired to real data |
| **Session 4** | Tenant list + profile wired to real data |
| **Session 5** | Leases list + rent roll wired to real data |
| **Session 6** | Dashboard wired to real data |
| **Session 7** | Activities + Tasks CRUD |
| **Session 8** | Calendar events CRUD |
| **Session 9** | Documents + Supabase Storage |
| **Session 10** | Auth (Supabase Auth) + user context |
| **Session 11** | Audit log |
| **Session 12** | Reports + rent roll export |

---

## 15. Known Technical Debt (from v0 phase)

- **Color system:** mix of inline styles and CSS variables across components.
  Fix: standardize to CSS variables + Tailwind config mapping before production.
  Do not attempt during v0 phase — revert risk is high.

- **StatusBadge variants:** some pages use incorrect variant names
  (e.g. "Lost" used for "Superseded" on OpportunityTerms).
  Fix: add correct variants to StatusBadge component in Session 1 cleanup.

- **Stage badge on Opportunity Detail:** shows "Under Fitout" instead of "Negotiation".
  Fix: StatusBadge variant mapping issue — fix in Session 1 cleanup.

- **V2/V1 terms show "Lost" badge:** should show "Superseded".
  Fix: add Superseded variant to StatusBadge.

- **Calendar mock data:** uses invented tenant names instead of real mock data.
  Fix: update in Session 8 when wiring calendar to real data.

- **Nike profile defaults to Starbucks:** routing/data issue in tenant detail page.
  Fix: Session 4 when wiring tenant profile to real data.

- **Forms page (/forms):** standalone forms page not yet built.
  Fix: build in Session 1 cleanup or keep as dev-only tool.

- **Log Activity drawer:** default "Call" selected state not rendering.
  Fix: minor useState initialization issue.