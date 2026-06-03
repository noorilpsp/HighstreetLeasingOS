import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  date,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const unitStatusEnum = pgEnum("unit_status", [
  "vacant",
  "occupied",
  "under_negotiation",
  "under_fitout",
  "reserved",
]);

export const opportunityStageEnum = pgEnum("opportunity_stage", [
  "inquiry",
  "qualified",
  "site_visit",
  "proposal",
  "negotiation",
  "loi",
  "legal",
  "signed",
  "lost",
]);

export const opportunityTypeEnum = pgEnum("opportunity_type", [
  "new",
  "renewal",
  "expansion",
  "relocation",
]);

export const contactRoleEnum = pgEnum("contact_role", [
  "decision_maker",
  "legal",
  "finance",
  "operations",
  "other",
]);

export const leaseStatusEnum = pgEnum("lease_status", [
  "active",
  "expired",
  "terminated",
  "pending_commencement",
]);

export const activityTypeEnum = pgEnum("activity_type", [
  "call",
  "meeting",
  "site_visit",
  "email",
  "note",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "open",
  "in_progress",
  "done",
]);

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "meeting",
  "site_visit",
  "call",
  "follow_up",
  "internal_review",
  "lease_expiry_reminder",
]);

export const documentTypeEnum = pgEnum("document_type", [
  "proposal",
  "loi",
  "lease_draft",
  "signed_lease",
  "floor_plan",
  "tenant_submission",
  "other",
]);

export const opportunityUnitStatusEnum = pgEnum("opportunity_unit_status", [
  "active",
  "on_hold",
  "rejected",
]);

export const inquirySubStatusEnum = pgEnum("inquiry_sub_status", [
  "new",
  "contacted",
  "in_review",
]);

export const qualifiedSubStatusEnum = pgEnum("qualified_sub_status", [
  "requirements_gathering",
  "meeting_scheduled",
  "meeting_completed",
  "waiting_response",
]);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const zones = pgTable("zones", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  floor: text("floor"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const units = pgTable(
  "units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unitNumber: text("unit_number").notNull().unique(),
    zoneId: uuid("zone_id")
      .notNull()
      .references(() => zones.id),
    areaSqm: numeric("area_sqm"),
    floor: text("floor"),
    status: unitStatusEnum("status").default("vacant").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("units_status_idx").on(table.status),
    index("units_zone_id_idx").on(table.zoneId),
  ]
);

export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  tradeName: text("trade_name"),
  category: text("category"),
  subCategory: text("sub_category"),
  nationality: text("nationality"),
  taxId: text("tax_id"),
  crNumber: text("cr_number"),
  website: text("website"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const brands = pgTable("brands", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category"),
  tenantId: uuid("tenant_id").references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id),
  name: text("name").notNull(),
  role: contactRoleEnum("role"),
  phone: text("phone"),
  email: text("email"),
  isPrimary: boolean("is_primary").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const opportunities = pgTable(
  "opportunities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id),
    stage: opportunityStageEnum("stage").default("inquiry").notNull(),
    type: opportunityTypeEnum("type").default("new").notNull(),
    priority: text("priority").default("medium"),
    assignedTo: uuid("assigned_to").references(() => users.id),
    source: text("source"),
    expectedCloseDate: date("expected_close_date"),
    lossReason: text("loss_reason"),
    subStatus: text("sub_status"),
    daysInStage: integer("days_in_stage").default(0).notNull(),
    stageChangedAt: timestamp("stage_changed_at").defaultNow().notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("opportunities_stage_idx").on(table.stage),
    index("opportunities_tenant_id_idx").on(table.tenantId),
    index("opportunities_assigned_to_idx").on(table.assignedTo),
  ]
);

export const opportunityUnits = pgTable("opportunity_units", {
  id: uuid("id").primaryKey().defaultRandom(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  unitId: uuid("unit_id")
    .notNull()
    .references(() => units.id),
  status: opportunityUnitStatusEnum("status").default("active").notNull(),
  isPrimary: boolean("is_primary").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const opportunityTerms = pgTable("opportunity_terms", {
  id: uuid("id").primaryKey().defaultRandom(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  askingRent: numeric("asking_rent"),
  proposedRent: numeric("proposed_rent"),
  leaseTermMonths: integer("lease_term_months"),
  rentFreeMonths: integer("rent_free_months"),
  fitoutContribution: numeric("fitout_contribution"),
  serviceCharge: numeric("service_charge"),
  escalationPct: numeric("escalation_pct"),
  notes: text("notes"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const leases = pgTable(
  "leases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => units.id),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    opportunityId: uuid("opportunity_id").references(() => opportunities.id),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    commencementDate: date("commencement_date"),
    rentCommencementDate: date("rent_commencement_date"),
    status: leaseStatusEnum("status").default("active").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("leases_status_idx").on(table.status),
    index("leases_end_date_idx").on(table.endDate),
    index("leases_unit_id_idx").on(table.unitId),
    index("leases_tenant_id_idx").on(table.tenantId),
  ]
);

export const leaseTerms = pgTable("lease_terms", {
  id: uuid("id").primaryKey().defaultRandom(),
  leaseId: uuid("lease_id")
    .notNull()
    .references(() => leases.id, { onDelete: "cascade" }),
  periodLabel: text("period_label"),
  rentPerSqm: numeric("rent_per_sqm"),
  monthlyRent: numeric("monthly_rent"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: activityTypeEnum("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    linkedTenantId: uuid("linked_tenant_id").references(() => tenants.id),
    linkedOpportunityId: uuid("linked_opportunity_id").references(
      () => opportunities.id
    ),
    linkedUnitId: uuid("linked_unit_id").references(() => units.id),
    linkedLeaseId: uuid("linked_lease_id").references(() => leases.id),
    createdBy: uuid("created_by").references(() => users.id),
    occurredAt: timestamp("occurred_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("activities_linked_opportunity_id_idx").on(table.linkedOpportunityId),
    index("activities_linked_tenant_id_idx").on(table.linkedTenantId),
  ]
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    dueDate: date("due_date"),
    assignedTo: uuid("assigned_to").references(() => users.id),
    linkedOpportunityId: uuid("linked_opportunity_id").references(
      () => opportunities.id
    ),
    linkedTenantId: uuid("linked_tenant_id").references(() => tenants.id),
    linkedUnitId: uuid("linked_unit_id").references(() => units.id),
    status: taskStatusEnum("status").default("open").notNull(),
    priority: taskPriorityEnum("priority").default("medium").notNull(),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("tasks_status_idx").on(table.status),
    index("tasks_due_date_idx").on(table.dueDate),
    index("tasks_assigned_to_idx").on(table.assignedTo),
  ]
);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  type: eventTypeEnum("type"),
  linkedTenantId: uuid("linked_tenant_id").references(() => tenants.id),
  linkedOpportunityId: uuid("linked_opportunity_id").references(
    () => opportunities.id
  ),
  linkedUnitId: uuid("linked_unit_id").references(() => units.id),
  linkedContactId: uuid("linked_contact_id").references(() => contacts.id),
  notes: text("notes"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  type: documentTypeEnum("type"),
  fileUrl: text("file_url").notNull(),
  version: integer("version").default(1).notNull(),
  linkedOpportunityId: uuid("linked_opportunity_id").references(
    () => opportunities.id
  ),
  linkedLeaseId: uuid("linked_lease_id").references(() => leases.id),
  linkedTenantId: uuid("linked_tenant_id").references(() => tenants.id),
  linkedUnitId: uuid("linked_unit_id").references(() => units.id),
  uploadedBy: uuid("uploaded_by").references(() => users.id),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    action: text("action").notNull(),
    oldValue: jsonb("old_value"),
    newValue: jsonb("new_value"),
    userId: uuid("user_id").references(() => users.id),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  (table) => [
    index("audit_log_entity_idx").on(table.entityType, table.entityId),
  ]
);
