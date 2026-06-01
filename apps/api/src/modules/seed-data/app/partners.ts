import type { PartnerType, Repositories } from "@runsheet/database";

type SeedContactFixture = {
  firstName: string;
  lastName?: string;
  role?: string;
  email?: string;
  phone?: string;
  isPrimary?: boolean;
  /** Seeds the contact then archives it, to exercise the archived-contact view. */
  archived?: boolean;
};

type SeedPartnerFixture = {
  name: string;
  type: PartnerType;
  status?: "active" | "archived";
  website?: string;
  emailDomain?: string;
  phone?: string;
  notes?: string;
  contacts: readonly SeedContactFixture[];
};

/**
 * Workspace-level demo partners + contacts mirroring `partners-list.png`
 * (5 active, 1 archived = "All 6"). Covers a primary contact, multiple
 * contacts, an archived contact, and a no-primary partner so the dashboard's
 * partner states have realistic data out of the box. No orders or portal data.
 */
const APP_SEED_PARTNERS: readonly SeedPartnerFixture[] = [
  {
    name: "Northstar Artist Agency",
    type: "agency",
    website: "https://northstaragency.com",
    emailDomain: "northstaragency.com",
    phone: "+44 20 7946 0011",
    notes: "Books most of the headline and support talent across the season.",
    contacts: [
      {
        firstName: "Mara",
        lastName: "Lind",
        role: "Talent Lead",
        email: "mara.lind@northstaragency.com",
        phone: "+44 20 7946 0012",
        isPrimary: true,
      },
      {
        firstName: "Theo",
        lastName: "Vance",
        role: "Logistics Coordinator",
        email: "theo.vance@northstaragency.com",
      },
      {
        firstName: "Priya",
        lastName: "Anand",
        role: "Accounts",
        email: "priya.anand@northstaragency.com",
        archived: true,
      },
    ],
  },
  {
    name: "StageGrid Crew",
    type: "crew_company",
    website: "https://stagegrid.io",
    emailDomain: "stagegrid.io",
    phone: "+44 161 496 0020",
    notes: "Build, stage, and rigging crew for the main and second stages.",
    contacts: [
      {
        firstName: "Dev",
        lastName: "Okonkwo",
        role: "Crew Chief",
        email: "dev.okonkwo@stagegrid.io",
        phone: "+44 161 496 0021",
        isPrimary: true,
      },
      {
        firstName: "Rosa",
        lastName: "Meijer",
        role: "Planning",
        email: "rosa.meijer@stagegrid.io",
      },
      {
        firstName: "Ivo",
        lastName: "Klein",
        role: "Site Lead",
        email: "ivo.klein@stagegrid.io",
      },
      {
        firstName: "Nia",
        lastName: "Brooks",
        role: "Accounts",
        email: "nia.brooks@stagegrid.io",
      },
    ],
  },
  {
    name: "BrightLine Security",
    type: "security",
    website: "https://brightline-sec.com",
    emailDomain: "brightline-sec.com",
    phone: "+44 113 496 0030",
    notes: "Perimeter, pit, and control-room security.",
    contacts: [
      {
        firstName: "Renee",
        lastName: "Cole",
        role: "Operations Manager",
        email: "renee.cole@brightline-sec.com",
        phone: "+44 113 496 0031",
        isPrimary: true,
      },
      {
        firstName: "Adam",
        lastName: "Shaw",
        role: "Control Room",
        email: "adam.shaw@brightline-sec.com",
      },
    ],
  },
  {
    name: "EchoPress Media",
    type: "press",
    website: "https://echopress.media",
    emailDomain: "echopress.media",
    notes: "Accreditation and on-site press desk — no single primary contact.",
    contacts: [
      {
        firstName: "Lena",
        lastName: "Voss",
        role: "Editor",
        email: "lena.voss@echopress.media",
      },
      {
        firstName: "Marco",
        lastName: "Reyes",
        role: "Photo Desk",
        email: "marco.reyes@echopress.media",
      },
    ],
  },
  {
    name: "GreenRoom Hospitality",
    type: "hospitality",
    website: "https://greenroomhq.com",
    emailDomain: "greenroomhq.com",
    phone: "+44 20 7946 0040",
    notes: "Artist hospitality, catering, and green-room management.",
    contacts: [
      {
        firstName: "Sam",
        lastName: "Iyer",
        role: "Hospitality Lead",
        email: "sam.iyer@greenroomhq.com",
        phone: "+44 20 7946 0041",
        isPrimary: true,
      },
      {
        firstName: "Fae",
        lastName: "Donnelly",
        role: "Catering",
        email: "fae.donnelly@greenroomhq.com",
      },
      {
        firstName: "Otis",
        lastName: "Bauer",
        role: "Bar Lead",
        email: "otis.bauer@greenroomhq.com",
      },
    ],
  },
  {
    name: "Voltline Suppliers",
    type: "supplier",
    status: "archived",
    website: "https://voltline.co",
    emailDomain: "voltline.co",
    phone: "+44 20 7946 0050",
    notes: "Power distribution and cabling — archived after last season.",
    contacts: [
      {
        firstName: "Hugo",
        lastName: "Marsh",
        role: "Account Manager",
        email: "hugo.marsh@voltline.co",
        phone: "+44 20 7946 0051",
        isPrimary: true,
      },
      {
        firstName: "Ada",
        lastName: "Flores",
        role: "Logistics",
        email: "ada.flores@voltline.co",
      },
    ],
  },
];

/**
 * Seeds the workspace's demo partners and contacts. Idempotent: a partner is
 * skipped (along with its contacts) when one already exists with the same
 * case-folded name. Respects the single active-primary invariant by flagging
 * exactly one primary contact per partner where specified.
 */
export const seedAppPartners = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    createdBy: string;
    fixtures?: readonly SeedPartnerFixture[];
  },
): Promise<void> => {
  const fixtures = args.fixtures ?? APP_SEED_PARTNERS;

  for (const fixture of fixtures) {
    const existing = await repos.partners.findByWorkspaceAndNameCI({
      workspaceId: args.workspaceId,
      name: fixture.name,
    });
    if (existing) continue;

    const partner = await repos.partners.create({
      workspaceId: args.workspaceId,
      name: fixture.name,
      type: fixture.type,
      ...(fixture.website ? { website: fixture.website } : {}),
      ...(fixture.emailDomain ? { emailDomain: fixture.emailDomain } : {}),
      ...(fixture.phone ? { phone: fixture.phone } : {}),
      ...(fixture.notes ? { notes: fixture.notes } : {}),
      createdByUserId: args.createdBy,
      updatedByUserId: args.createdBy,
    });

    for (const contact of fixture.contacts) {
      const created = await repos.partnerContacts.create({
        partnerId: partner.id,
        firstName: contact.firstName,
        ...(contact.lastName ? { lastName: contact.lastName } : {}),
        ...(contact.role ? { role: contact.role } : {}),
        ...(contact.email ? { email: contact.email } : {}),
        ...(contact.phone ? { phone: contact.phone } : {}),
        ...(contact.isPrimary ? { isPrimary: true } : {}),
        createdByUserId: args.createdBy,
        updatedByUserId: args.createdBy,
      });

      if (contact.archived) {
        await repos.partnerContacts.setStatus({
          id: created.id,
          status: "archived",
          archivedAt: new Date(),
          updatedByUserId: args.createdBy,
        });
      }
    }

    if (fixture.status === "archived") {
      await repos.partners.setStatus({
        id: partner.id,
        status: "archived",
        archivedAt: new Date(),
        updatedByUserId: args.createdBy,
      });
    }
  }
};
