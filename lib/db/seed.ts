import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import * as schema from "./schema";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set in .env.local");
}

const client = postgres(connectionString, { prepare: false });
const db = drizzle(client, { schema });

// Deterministic IDs for cross-referencing during seed
const IDS = {
  users: {
    noor: "11111111-1111-4111-8111-111111111101",
    sara: "11111111-1111-4111-8111-111111111102",
    ahmed: "11111111-1111-4111-8111-111111111103",
  },
  zones: {
    zoneA: "22222222-2222-4222-8222-222222222201",
    zoneB: "22222222-2222-4222-8222-222222222202",
    zoneC: "22222222-2222-4222-8222-222222222203",
    zoneD: "22222222-2222-4222-8222-222222222204",
    foodCourt: "22222222-2222-4222-8222-222222222205",
    luxuryWing: "22222222-2222-4222-8222-222222222206",
  },
  units: {
    a101: "33333333-3333-4333-8333-333333333301",
    a102: "33333333-3333-4333-8333-333333333302",
    aAnchor: "33333333-3333-4333-8333-333333333303",
    b204: "33333333-3333-4333-8333-333333333304",
    b205: "33333333-3333-4333-8333-333333333305",
    b201: "33333333-3333-4333-8333-333333333306",
    c201: "33333333-3333-4333-8333-333333333307",
    c310: "33333333-3333-4333-8333-333333333308",
    c311: "33333333-3333-4333-8333-333333333309",
    d401: "33333333-3333-4333-8333-333333333310",
    f01: "33333333-3333-4333-8333-333333333311",
    f08: "33333333-3333-4333-8333-333333333312",
    l02: "33333333-3333-4333-8333-333333333313",
  },
  tenants: {
    nike: "44444444-4444-4444-8444-444444444401",
    zara: "44444444-4444-4444-8444-444444444402",
    hm: "44444444-4444-4444-8444-444444444403",
    starbucks: "44444444-4444-4444-8444-444444444404",
    mcdonalds: "44444444-4444-4444-8444-444444444405",
    carrefour: "44444444-4444-4444-8444-444444444406",
    adidas: "44444444-4444-4444-8444-444444444407",
    luxuryWatch: "44444444-4444-4444-8444-444444444408",
    shakeShack: "44444444-4444-4444-8444-444444444409",
    potteryBarn: "44444444-4444-4444-8444-444444444410",
    formerTenant: "44444444-4444-4444-8444-444444444411",
    previousFb: "44444444-4444-4444-8444-444444444412",
    terminatedTenant: "44444444-4444-4444-8444-444444444413",
  },
  opportunities: {
    opp1: "55555555-5555-4555-8555-555555555501",
    opp2: "55555555-5555-4555-8555-555555555502",
    opp3: "55555555-5555-4555-8555-555555555503",
    opp4: "55555555-5555-4555-8555-555555555504",
    opp5: "55555555-5555-4555-8555-555555555505",
    opp6: "55555555-5555-4555-8555-555555555506",
    opp7: "55555555-5555-4555-8555-555555555507",
    opp8: "55555555-5555-4555-8555-555555555508",
    opp9: "55555555-5555-4555-8555-555555555509",
    opp10: "55555555-5555-4555-8555-555555555510",
    opp11: "55555555-5555-4555-8555-555555555511",
    opp12: "55555555-5555-4555-8555-555555555512",
    opp13: "55555555-5555-4555-8555-555555555513",
    opp14: "55555555-5555-4555-8555-555555555514",
  },
};

function parseDate(day: number, month: number, year: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

async function clearTables() {
  await db.execute(sql`
    TRUNCATE TABLE
      audit_log,
      documents,
      events,
      tasks,
      activities,
      lease_terms,
      leases,
      opportunity_terms,
      opportunity_units,
      opportunities,
      contacts,
      brands,
      tenants,
      units,
      zones,
      users
    CASCADE
  `);
}

async function seed() {
  console.log("Clearing existing data...");
  await clearTables();

  // 1. Users
  console.log("Seeding users...");
  await db.insert(schema.users).values([
    {
      id: IDS.users.noor,
      email: "noor@leasingos.com",
      fullName: "Noor",
    },
    {
      id: IDS.users.sara,
      email: "sara@leasingos.com",
      fullName: "Sara",
    },
    {
      id: IDS.users.ahmed,
      email: "ahmed@leasingos.com",
      fullName: "Ahmed",
    },
  ]);

  // 2. Zones
  console.log("Seeding zones...");
  await db.insert(schema.zones).values([
    { id: IDS.zones.zoneA, name: "Zone A", floor: "Ground Floor" },
    { id: IDS.zones.zoneB, name: "Zone B", floor: "First Floor" },
    { id: IDS.zones.zoneC, name: "Zone C", floor: "Second Floor" },
    { id: IDS.zones.zoneD, name: "Zone D", floor: "Third Floor" },
    { id: IDS.zones.foodCourt, name: "Food Court", floor: "Ground Floor" },
    { id: IDS.zones.luxuryWing, name: "Luxury Wing", floor: "Ground Floor" },
  ]);

  // 3. Units
  console.log("Seeding units...");
  await db.insert(schema.units).values([
    {
      id: IDS.units.a101,
      unitNumber: "A-101",
      zoneId: IDS.zones.zoneA,
      areaSqm: "210",
      floor: "Ground Floor",
      status: "occupied",
    },
    {
      id: IDS.units.a102,
      unitNumber: "A-102",
      zoneId: IDS.zones.zoneA,
      areaSqm: "185",
      floor: "Ground Floor",
      status: "vacant",
    },
    {
      id: IDS.units.aAnchor,
      unitNumber: "A-Anchor",
      zoneId: IDS.zones.zoneA,
      areaSqm: "2400",
      floor: "Ground Floor",
      status: "occupied",
    },
    {
      id: IDS.units.b204,
      unitNumber: "B-204",
      zoneId: IDS.zones.zoneB,
      areaSqm: "95",
      floor: "First Floor",
      status: "under_negotiation",
    },
    {
      id: IDS.units.b205,
      unitNumber: "B-205",
      zoneId: IDS.zones.zoneB,
      areaSqm: "110",
      floor: "First Floor",
      status: "occupied",
    },
    {
      id: IDS.units.b201,
      unitNumber: "B-201",
      zoneId: IDS.zones.zoneB,
      areaSqm: "75",
      floor: "First Floor",
      status: "vacant",
    },
    {
      id: IDS.units.c201,
      unitNumber: "C-201",
      zoneId: IDS.zones.zoneC,
      areaSqm: "180",
      floor: "Second Floor",
      status: "occupied",
    },
    {
      id: IDS.units.c310,
      unitNumber: "C-310",
      zoneId: IDS.zones.zoneC,
      areaSqm: "320",
      floor: "Second Floor",
      status: "occupied",
    },
    {
      id: IDS.units.c311,
      unitNumber: "C-311",
      zoneId: IDS.zones.zoneC,
      areaSqm: "290",
      floor: "Second Floor",
      status: "vacant",
    },
    {
      id: IDS.units.d401,
      unitNumber: "D-401",
      zoneId: IDS.zones.zoneD,
      areaSqm: "150",
      floor: "Third Floor",
      status: "occupied",
    },
    {
      id: IDS.units.f01,
      unitNumber: "F-01",
      zoneId: IDS.zones.foodCourt,
      areaSqm: "45",
      floor: "Ground Floor",
      status: "occupied",
    },
    {
      id: IDS.units.f08,
      unitNumber: "F-08",
      zoneId: IDS.zones.foodCourt,
      areaSqm: "38",
      floor: "Ground Floor",
      status: "under_negotiation",
    },
    {
      id: IDS.units.l02,
      unitNumber: "L-02",
      zoneId: IDS.zones.luxuryWing,
      areaSqm: "180",
      floor: "Ground Floor",
      status: "under_fitout",
    },
  ]);

  // 4. Tenants (10 primary + 3 historical for expired/terminated leases)
  console.log("Seeding tenants...");
  await db.insert(schema.tenants).values([
    { id: IDS.tenants.nike, name: "Nike", category: "Sports" },
    { id: IDS.tenants.zara, name: "Zara", category: "Fashion" },
    { id: IDS.tenants.hm, name: "H&M", category: "Fashion" },
    { id: IDS.tenants.starbucks, name: "Starbucks", category: "F&B" },
    { id: IDS.tenants.mcdonalds, name: "McDonald's", category: "F&B" },
    { id: IDS.tenants.carrefour, name: "Carrefour", category: "Anchor" },
    { id: IDS.tenants.adidas, name: "Adidas", category: "Sports" },
    {
      id: IDS.tenants.luxuryWatch,
      name: "Luxury Watch Brand",
      category: "Luxury",
    },
    { id: IDS.tenants.shakeShack, name: "Shake Shack", category: "F&B" },
    {
      id: IDS.tenants.potteryBarn,
      name: "Pottery Barn",
      category: "Home & Lifestyle",
    },
    {
      id: IDS.tenants.formerTenant,
      name: "Former Tenant Co.",
      category: "Fashion",
    },
    {
      id: IDS.tenants.previousFb,
      name: "Previous F&B",
      category: "F&B",
    },
    {
      id: IDS.tenants.terminatedTenant,
      name: "Terminated Tenant",
      category: "Home & Lifestyle",
    },
  ]);

  // 5. Contacts
  console.log("Seeding contacts...");
  await db.insert(schema.contacts).values([
    {
      tenantId: IDS.tenants.nike,
      name: "James Wilson",
      role: "decision_maker",
      email: "j.wilson@nike.com",
      phone: "+971 50 123 4567",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.zara,
      name: "Maria Santos",
      role: "decision_maker",
      email: "m.santos@zara.com",
      phone: "+971 50 234 5678",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.hm,
      name: "Erik Lindqvist",
      role: "decision_maker",
      email: "e.lindqvist@hm.com",
      phone: "+971 50 345 6789",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.starbucks,
      name: "Layla Ahmed",
      role: "decision_maker",
      email: "l.ahmed@starbucks.com",
      phone: "+971 50 456 7890",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.mcdonalds,
      name: "Karim Hassan",
      role: "decision_maker",
      email: "k.hassan@mcdonalds.com",
      phone: "+971 50 567 8901",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.carrefour,
      name: "Pierre Dubois",
      role: "decision_maker",
      email: "p.dubois@carrefour.com",
      phone: "+971 50 678 9012",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.adidas,
      name: "Thomas Müller",
      role: "decision_maker",
      email: "t.muller@adidas.com",
      phone: "+971 50 789 0123",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.luxuryWatch,
      name: "Sophie Laurent",
      role: "decision_maker",
      email: "s.laurent@luxurywatch.com",
      phone: "+971 50 890 1234",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.shakeShack,
      name: "Marcus Chen",
      role: "decision_maker",
      email: "m.chen@shakeshack.com",
      phone: "+971 50 901 2345",
      isPrimary: true,
    },
    {
      tenantId: IDS.tenants.potteryBarn,
      name: "Sarah Johnson",
      role: "decision_maker",
      email: "s.johnson@potterybarn.com",
      phone: "+971 50 012 3456",
      isPrimary: true,
    },
  ]);

  // 6. Leases (14 from mock — D-402 unit omitted; 13 leases on seeded units)
  console.log("Seeding leases...");
  const leaseRows = await db
    .insert(schema.leases)
    .values([
      {
        unitId: IDS.units.a101,
        tenantId: IDS.tenants.nike,
        startDate: parseDate(1, 3, 2024),
        endDate: parseDate(15, 3, 2027),
        status: "active",
      },
      {
        unitId: IDS.units.aAnchor,
        tenantId: IDS.tenants.carrefour,
        startDate: parseDate(1, 1, 2020),
        endDate: parseDate(1, 1, 2028),
        status: "active",
      },
      {
        unitId: IDS.units.b204,
        tenantId: IDS.tenants.starbucks,
        startDate: parseDate(1, 6, 2022),
        endDate: parseDate(31, 5, 2026),
        status: "active",
      },
      {
        unitId: IDS.units.b205,
        tenantId: IDS.tenants.zara,
        startDate: parseDate(1, 8, 2022),
        endDate: parseDate(1, 8, 2026),
        status: "active",
      },
      {
        unitId: IDS.units.c201,
        tenantId: IDS.tenants.hm,
        startDate: parseDate(20, 6, 2021),
        endDate: parseDate(20, 6, 2026),
        status: "active",
      },
      {
        unitId: IDS.units.c310,
        tenantId: IDS.tenants.zara,
        startDate: parseDate(1, 9, 2021),
        endDate: parseDate(1, 9, 2026),
        status: "active",
        notes: "Second unit",
      },
      {
        unitId: IDS.units.d401,
        tenantId: IDS.tenants.adidas,
        startDate: parseDate(1, 12, 2023),
        endDate: parseDate(30, 11, 2026),
        status: "active",
      },
      {
        unitId: IDS.units.f01,
        tenantId: IDS.tenants.mcdonalds,
        startDate: parseDate(10, 9, 2021),
        endDate: parseDate(10, 9, 2026),
        status: "active",
      },
      {
        unitId: IDS.units.f08,
        tenantId: IDS.tenants.shakeShack,
        startDate: parseDate(1, 6, 2026),
        endDate: parseDate(31, 5, 2028),
        status: "pending_commencement",
      },
      {
        unitId: IDS.units.l02,
        tenantId: IDS.tenants.luxuryWatch,
        startDate: parseDate(1, 8, 2026),
        endDate: parseDate(31, 7, 2031),
        status: "pending_commencement",
      },
      {
        unitId: IDS.units.a102,
        tenantId: IDS.tenants.formerTenant,
        startDate: parseDate(1, 1, 2023),
        endDate: parseDate(31, 12, 2025),
        status: "expired",
      },
      {
        unitId: IDS.units.b201,
        tenantId: IDS.tenants.previousFb,
        startDate: parseDate(1, 3, 2021),
        endDate: parseDate(28, 2, 2025),
        status: "expired",
      },
      {
        unitId: IDS.units.c311,
        tenantId: IDS.tenants.terminatedTenant,
        startDate: parseDate(1, 1, 2024),
        endDate: parseDate(31, 12, 2025),
        status: "terminated",
      },
    ])
    .returning({ id: schema.leases.id });

  // Lease terms with monthly rent from mock
  await db.insert(schema.leaseTerms).values([
    { leaseId: leaseRows[0]!.id, monthlyRent: "72000", periodLabel: "Full term" },
    { leaseId: leaseRows[1]!.id, monthlyRent: "180000", periodLabel: "Full term" },
    { leaseId: leaseRows[2]!.id, monthlyRent: "38000", periodLabel: "Full term" },
    { leaseId: leaseRows[3]!.id, monthlyRent: "95000", periodLabel: "Full term" },
    { leaseId: leaseRows[4]!.id, monthlyRent: "76000", periodLabel: "Full term" },
    { leaseId: leaseRows[5]!.id, monthlyRent: "88000", periodLabel: "Full term" },
    { leaseId: leaseRows[6]!.id, monthlyRent: "54000", periodLabel: "Full term" },
    { leaseId: leaseRows[7]!.id, monthlyRent: "42000", periodLabel: "Full term" },
    { leaseId: leaseRows[8]!.id, monthlyRent: "28000", periodLabel: "Full term" },
    { leaseId: leaseRows[9]!.id, monthlyRent: "120000", periodLabel: "Full term" },
    { leaseId: leaseRows[10]!.id, monthlyRent: "45000", periodLabel: "Full term" },
    { leaseId: leaseRows[11]!.id, monthlyRent: "32000", periodLabel: "Full term" },
    { leaseId: leaseRows[12]!.id, monthlyRent: "38000", periodLabel: "Full term" },
  ]);

  // 7. Opportunities
  console.log("Seeding opportunities...");
  await db.insert(schema.opportunities).values([
    {
      id: IDS.opportunities.opp1,
      title: "Pottery Barn — C-311",
      tenantId: IDS.tenants.potteryBarn,
      stage: "inquiry",
      type: "new",
      assignedTo: IDS.users.noor,
      subStatus: "new",
      daysInStage: 2,
    },
    {
      id: IDS.opportunities.opp2,
      title: "Local F&B Brand — F-08",
      stage: "inquiry",
      type: "new",
      assignedTo: IDS.users.sara,
      subStatus: "contacted",
      daysInStage: 8,
    },
    {
      id: IDS.opportunities.opp3,
      title: "Tim Hortons — B-201",
      stage: "inquiry",
      type: "new",
      assignedTo: IDS.users.ahmed,
      subStatus: "in_review",
      daysInStage: 5,
    },
    {
      id: IDS.opportunities.opp4,
      title: "Zara Home — B-201",
      stage: "qualified",
      type: "new",
      assignedTo: IDS.users.noor,
      subStatus: "meeting_scheduled",
      daysInStage: 12,
    },
    {
      id: IDS.opportunities.opp5,
      title: "Shake Shack — F-08",
      tenantId: IDS.tenants.shakeShack,
      stage: "qualified",
      type: "new",
      assignedTo: IDS.users.ahmed,
      subStatus: "requirements_gathering",
      daysInStage: 9,
    },
    {
      id: IDS.opportunities.opp6,
      title: "Adidas — D-401",
      tenantId: IDS.tenants.adidas,
      stage: "site_visit",
      type: "new",
      assignedTo: IDS.users.sara,
      daysInStage: 6,
    },
    {
      id: IDS.opportunities.opp7,
      title: "Nike — A-101",
      tenantId: IDS.tenants.nike,
      stage: "proposal",
      type: "new",
      assignedTo: IDS.users.noor,
      daysInStage: 18,
    },
    {
      id: IDS.opportunities.opp8,
      title: "Adidas Expansion — C-311",
      tenantId: IDS.tenants.adidas,
      stage: "proposal",
      type: "expansion",
      assignedTo: IDS.users.sara,
      daysInStage: 22,
    },
    {
      id: IDS.opportunities.opp9,
      title: "Starbucks — Unit B-204 Renewal",
      tenantId: IDS.tenants.starbucks,
      stage: "negotiation",
      type: "renewal",
      priority: "high",
      assignedTo: IDS.users.noor,
      subStatus: "waiting_response",
      daysInStage: 31,
      expectedCloseDate: parseDate(30, 6, 2026),
      source: "Existing Tenant",
    },
    {
      id: IDS.opportunities.opp10,
      title: "Zara — C-310 Renewal",
      tenantId: IDS.tenants.zara,
      stage: "negotiation",
      type: "renewal",
      assignedTo: IDS.users.ahmed,
      daysInStage: 19,
    },
    {
      id: IDS.opportunities.opp11,
      title: "Luxury Watch Brand — L-02",
      tenantId: IDS.tenants.luxuryWatch,
      stage: "loi",
      type: "new",
      assignedTo: IDS.users.noor,
      daysInStage: 14,
    },
    {
      id: IDS.opportunities.opp12,
      title: "Shake Shack — F-01",
      tenantId: IDS.tenants.shakeShack,
      stage: "legal",
      type: "new",
      assignedTo: IDS.users.sara,
      daysInStage: 28,
    },
    {
      id: IDS.opportunities.opp13,
      title: "H&M — C-201 Renewal",
      tenantId: IDS.tenants.hm,
      stage: "signed",
      type: "renewal",
      assignedTo: IDS.users.ahmed,
      daysInStage: 4,
    },
    {
      id: IDS.opportunities.opp14,
      title: "H&M Home — C-311",
      stage: "lost",
      type: "new",
      assignedTo: IDS.users.ahmed,
      lossReason: "Chose competitor mall",
      daysInStage: 45,
    },
  ]);

  // Opportunity units
  await db.insert(schema.opportunityUnits).values([
    {
      opportunityId: IDS.opportunities.opp1,
      unitId: IDS.units.c311,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp2,
      unitId: IDS.units.f08,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp3,
      unitId: IDS.units.b201,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp4,
      unitId: IDS.units.b201,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp5,
      unitId: IDS.units.f08,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp6,
      unitId: IDS.units.d401,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp7,
      unitId: IDS.units.a101,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp8,
      unitId: IDS.units.c311,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp9,
      unitId: IDS.units.b204,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp10,
      unitId: IDS.units.c310,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp11,
      unitId: IDS.units.l02,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp12,
      unitId: IDS.units.f01,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp13,
      unitId: IDS.units.c201,
      isPrimary: true,
    },
    {
      opportunityId: IDS.opportunities.opp14,
      unitId: IDS.units.c311,
      isPrimary: true,
      status: "rejected",
    },
  ]);

  // Starbucks opportunity terms (3 versions)
  await db.insert(schema.opportunityTerms).values([
    {
      opportunityId: IDS.opportunities.opp9,
      version: 1,
      askingRent: "52000",
      proposedRent: "44000",
      leaseTermMonths: 36,
      createdBy: IDS.users.noor,
    },
    {
      opportunityId: IDS.opportunities.opp9,
      version: 2,
      proposedRent: "46000",
      rentFreeMonths: 1,
      fitoutContribution: "100000",
      leaseTermMonths: 36,
      createdBy: IDS.users.noor,
    },
    {
      opportunityId: IDS.opportunities.opp9,
      version: 3,
      proposedRent: "48000",
      rentFreeMonths: 2,
      fitoutContribution: "150000",
      escalationPct: "5",
      leaseTermMonths: 36,
      serviceCharge: "4500",
      createdBy: IDS.users.noor,
      notes:
        "Updated proposal based on tenant feedback. Fit-out contribution adjusted to reflect market standards.",
    },
  ]);

  // 8. Activities (Starbucks renewal)
  console.log("Seeding activities...");
  await db.insert(schema.activities).values([
    {
      type: "call",
      title: "Call with tenant",
      body: "Discussed lease renewal terms and fit-out requirements",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedTenantId: IDS.tenants.starbucks,
      linkedUnitId: IDS.units.b204,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-31T14:30:00"),
    },
    {
      type: "email",
      title: "Proposal sent",
      body: "Sent revised lease renewal proposal (V3)",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedTenantId: IDS.tenants.starbucks,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-30T11:15:00"),
    },
    {
      type: "site_visit",
      title: "Site visit completed",
      body: "Inspected unit condition with tenant management",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedUnitId: IDS.units.b204,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-26T10:00:00"),
    },
    {
      type: "note",
      title: "Internal note",
      body: "Tenant keen on renewal but needs fit-out support",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedTenantId: IDS.tenants.starbucks,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-25T16:00:00"),
    },
    {
      type: "call",
      title: "Initial call",
      body: "Tenant expressed interest in lease renewal",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedTenantId: IDS.tenants.starbucks,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-20T09:30:00"),
    },
    {
      type: "email",
      title: "Initial proposal",
      body: "Sent first lease renewal proposal (V1)",
      linkedOpportunityId: IDS.opportunities.opp9,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-05-15T14:00:00"),
    },
    {
      type: "note",
      title: "Opportunity created",
      body: "Renewal opportunity created for Starbucks",
      linkedOpportunityId: IDS.opportunities.opp9,
      linkedTenantId: IDS.tenants.starbucks,
      createdBy: IDS.users.noor,
      occurredAt: new Date("2026-04-15T10:00:00"),
    },
  ]);

  // 9. Tasks (12 from Tasks page mock)
  console.log("Seeding tasks...");
  await db.insert(schema.tasks).values([
    {
      title: "Send revised lease draft to Starbucks",
      priority: "high",
      dueDate: parseDate(30, 5, 2026),
      assignedTo: IDS.users.noor,
      linkedOpportunityId: IDS.opportunities.opp9,
      status: "open",
      createdBy: IDS.users.noor,
    },
    {
      title: "Collect trade license from Zara",
      priority: "medium",
      dueDate: parseDate(29, 5, 2026),
      assignedTo: IDS.users.sara,
      linkedTenantId: IDS.tenants.zara,
      status: "open",
      createdBy: IDS.users.sara,
    },
    {
      title: "Follow up with Nike legal team",
      priority: "high",
      dueDate: parseDate(1, 6, 2026),
      assignedTo: IDS.users.noor,
      linkedOpportunityId: IDS.opportunities.opp7,
      status: "open",
      createdBy: IDS.users.noor,
    },
    {
      title: "Schedule H&M renewal discussion",
      priority: "high",
      dueDate: parseDate(1, 6, 2026),
      assignedTo: IDS.users.ahmed,
      linkedTenantId: IDS.tenants.hm,
      status: "open",
      createdBy: IDS.users.ahmed,
    },
    {
      title: "Review Luxury Watch Brand LOI draft",
      priority: "medium",
      dueDate: parseDate(1, 6, 2026),
      assignedTo: IDS.users.noor,
      linkedOpportunityId: IDS.opportunities.opp11,
      status: "open",
      createdBy: IDS.users.noor,
    },
    {
      title: "Get fit-out approval from management",
      priority: "high",
      dueDate: parseDate(3, 6, 2026),
      assignedTo: IDS.users.noor,
      linkedOpportunityId: IDS.opportunities.opp9,
      status: "open",
      createdBy: IDS.users.noor,
    },
    {
      title: "Prepare Pottery Barn site visit brief",
      priority: "medium",
      dueDate: parseDate(4, 6, 2026),
      assignedTo: IDS.users.sara,
      linkedOpportunityId: IDS.opportunities.opp1,
      status: "open",
      createdBy: IDS.users.sara,
    },
    {
      title: "Update unit availability for Zone C",
      priority: "low",
      dueDate: parseDate(4, 6, 2026),
      assignedTo: IDS.users.ahmed,
      linkedUnitId: IDS.units.c311,
      status: "open",
      createdBy: IDS.users.ahmed,
    },
    {
      title: "Send Shake Shack welcome pack",
      priority: "medium",
      dueDate: parseDate(5, 6, 2026),
      assignedTo: IDS.users.sara,
      linkedTenantId: IDS.tenants.shakeShack,
      status: "open",
      createdBy: IDS.users.sara,
    },
    {
      title: "Prepare Q3 leasing report",
      priority: "low",
      dueDate: parseDate(15, 6, 2026),
      assignedTo: IDS.users.noor,
      status: "open",
      createdBy: IDS.users.noor,
    },
    {
      title: "Review Carrefour anchor renewal options",
      priority: "medium",
      dueDate: parseDate(20, 6, 2026),
      assignedTo: IDS.users.ahmed,
      linkedTenantId: IDS.tenants.carrefour,
      status: "open",
      createdBy: IDS.users.ahmed,
    },
    {
      title: "Sent Nike initial proposal",
      priority: "high",
      dueDate: parseDate(1, 6, 2026),
      assignedTo: IDS.users.noor,
      linkedOpportunityId: IDS.opportunities.opp7,
      status: "done",
      createdBy: IDS.users.noor,
    },
  ]);

  // 10. Events (June 2026 calendar mock, mapped to LeasingOS entities)
  console.log("Seeding events...");
  await db.insert(schema.events).values([
    {
      title: "Pottery Barn Site Visit — C-311",
      type: "site_visit",
      startTime: new Date("2026-06-01T10:00:00"),
      endTime: new Date("2026-06-01T11:00:00"),
      linkedTenantId: IDS.tenants.potteryBarn,
      linkedUnitId: IDS.units.c311,
      linkedOpportunityId: IDS.opportunities.opp1,
      createdBy: IDS.users.sara,
      notes: "Scheduled walkthrough of the property",
    },
    {
      title: "Starbucks Renewal Follow-up Call",
      type: "call",
      startTime: new Date("2026-06-01T12:30:00"),
      endTime: new Date("2026-06-01T13:00:00"),
      linkedTenantId: IDS.tenants.starbucks,
      linkedOpportunityId: IDS.opportunities.opp9,
      createdBy: IDS.users.noor,
      notes: "Follow-up on lease renewal terms",
    },
    {
      title: "Nike Proposal Review",
      type: "meeting",
      startTime: new Date("2026-06-01T14:00:00"),
      endTime: new Date("2026-06-01T15:00:00"),
      linkedTenantId: IDS.tenants.nike,
      linkedOpportunityId: IDS.opportunities.opp7,
      createdBy: IDS.users.noor,
      notes: "Review new lease proposal terms",
    },
    {
      title: "Leasing Team Weekly Sync",
      type: "internal_review",
      startTime: new Date("2026-06-02T09:00:00"),
      endTime: new Date("2026-06-02T10:00:00"),
      createdBy: IDS.users.noor,
      notes: "Weekly team sync meeting",
    },
    {
      title: "Adidas Unit Inspection — D-401",
      type: "site_visit",
      startTime: new Date("2026-06-03T15:00:00"),
      endTime: new Date("2026-06-03T16:00:00"),
      linkedTenantId: IDS.tenants.adidas,
      linkedUnitId: IDS.units.d401,
      linkedOpportunityId: IDS.opportunities.opp6,
      createdBy: IDS.users.sara,
      notes: "Routine property inspection",
    },
    {
      title: "Shake Shack Legal Review",
      type: "follow_up",
      startTime: new Date("2026-06-04T11:00:00"),
      endTime: new Date("2026-06-04T12:00:00"),
      linkedTenantId: IDS.tenants.shakeShack,
      linkedOpportunityId: IDS.opportunities.opp12,
      createdBy: IDS.users.sara,
      notes: "Review lease terms with legal",
    },
    {
      title: "Leasing Policy Update Review",
      type: "internal_review",
      startTime: new Date("2026-06-05T10:00:00"),
      endTime: new Date("2026-06-05T11:00:00"),
      createdBy: IDS.users.ahmed,
      notes: "Review new leasing policy",
    },
  ]);

  // Report counts
  console.log("\n--- Seed complete. Row counts ---");
  const tables = [
    "users",
    "zones",
    "units",
    "tenants",
    "contacts",
    "leases",
    "lease_terms",
    "opportunities",
    "opportunity_units",
    "opportunity_terms",
    "activities",
    "tasks",
    "events",
  ] as const;

  for (const table of tables) {
    const result = await db.execute(
      sql.raw(`SELECT COUNT(*)::int AS count FROM ${table}`)
    );
    const count = (result[0] as { count: number }).count;
    console.log(`${table}: ${count}`);
  }

  await client.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
