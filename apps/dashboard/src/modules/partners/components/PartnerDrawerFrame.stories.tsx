import { WorkspaceSide } from "@runsheet/ui/components/layout/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, graphql as mswGraphql } from "msw";
import { expect, fn, userEvent } from "storybook/test";
import { CombinedError } from "urql";
import { PartnerDrawerFrame } from "@/modules/partners/components/partner-drawer";
import type { PartnersDrawerRoute } from "@/modules/partners/lib/parse-partner-route";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";
import type { PartnerDetailRecord } from "../api/use-partner-detail";

const PARTNER_PERMISSIONS = [
  "workspace.view",
  "partner.view",
  "partner.create",
  "partner.update",
  "partner.archive",
  "partner.restore",
  "partner.contacts.view",
  "partner.contacts.create",
  "partner.contacts.update",
  "partner.contacts.archive",
  "partner.contacts.restore",
  "partner.activity.view",
];

const workspace = createMockWorkspace({
  name: "Runsheet HQ",
  slug: "runsheet-hq",
  permissions: PARTNER_PERMISSIONS,
});

const partner = {
  id: "ptr_northstar",
  name: "Northstar Artist Agency",
  type: "AGENCY",
  status: "ACTIVE",
  website: "https://northstaragency.com",
  emailDomain: "northstaragency.com",
  phone: "+31 20 123 4567",
  notes: "Handles headliner artist hospitality and advance crew coordination.",
  createdAt: "2026-03-24T10:00:00.000Z",
  updatedAt: "2026-05-28T10:00:00.000Z",
  contacts: [
    {
      id: "pcon_mara",
      firstName: "Mara",
      lastName: "Lind",
      email: "mara@northstaragency.com",
      phone: "+31 20 765 4321",
      role: "Talent Lead",
      notes: "Primary escalation contact for show-day artist movements.",
      isPrimary: true,
      status: "ACTIVE",
      createdAt: "2026-03-24T10:15:00.000Z",
      updatedAt: "2026-05-28T10:00:00.000Z",
    },
    {
      id: "pcon_eli",
      firstName: "Eli",
      lastName: "Vos",
      email: "eli@northstaragency.com",
      phone: null,
      role: "Travel Coordinator",
      notes: null,
      isPrimary: false,
      status: "ACTIVE",
      createdAt: "2026-03-26T08:00:00.000Z",
      updatedAt: "2026-05-18T12:00:00.000Z",
    },
    {
      id: "pcon_archive",
      firstName: "Nina",
      lastName: "Berg",
      email: "nina@northstaragency.com",
      phone: null,
      role: "Former Booker",
      notes: null,
      isPrimary: false,
      status: "ARCHIVED",
      createdAt: "2026-02-20T08:00:00.000Z",
      updatedAt: "2026-04-12T12:00:00.000Z",
    },
  ],
} satisfies PartnerDetailRecord;

const archivedPartner = {
  ...partner,
  status: "ARCHIVED",
  updatedAt: "2026-05-29T12:00:00.000Z",
} satisfies PartnerDetailRecord;

const baseCallbacks = {
  onClose: fn(),
  onOpenTab: fn(),
  onOpenEdit: fn(),
  onOpenCreateContact: fn(),
  onOpenEditContact: fn(),
  onCreated: fn(),
  onChanged: fn(),
};

const partnerQuery = (record: PartnerDetailRecord | null = partner) => ({
  partner: record,
  fetching: false,
  error: undefined,
  refetch: fn(),
});

const drawerRoute = (tab: "details" | "contacts" | "activity") =>
  ({
    kind: "partner",
    partnerId: partner.id,
    tab,
  }) satisfies PartnersDrawerRoute;

const meta = {
  title: "Dashboard/Partners/PartnerDrawerFrame",
  component: PartnerDrawerFrame,
  args: {
    workspace,
    drawerRoute: drawerRoute("details"),
    partnerQuery: partnerQuery(),
    callbacks: baseCallbacks,
  },
  decorators: [
    (Story) => (
      <div className="flex h-screen bg-sidebar p-3">
        <WorkspaceSide className="w-full lg:max-w-xl xl:max-w-2xl">
          <Story />
        </WorkspaceSide>
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof PartnerDrawerFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DetailsTab: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await expect(args.callbacks.onClose).toHaveBeenCalled();
  },
};

export const ContactsTab: Story = {
  args: {
    drawerRoute: drawerRoute("contacts"),
  },
};

export const ActivityTab: Story = {
  args: {
    drawerRoute: drawerRoute("activity"),
  },
  parameters: {
    msw: {
      handlers: [
        mswGraphql.query("PartnerActivity", () =>
          HttpResponse.json({
            data: {
              partnerActivity: {
                totalCount: 2,
                pageInfo: { hasNextPage: false, endCursor: null },
                edges: [
                  {
                    cursor: "cursor-1",
                    node: {
                      id: "act_partner_updated",
                      type: "partner.updated",
                      summary: partner.name,
                      eventId: null,
                      event: null,
                      actorType: "user",
                      actorLabel: "Alex Riley",
                      actorUserId: "user_alex",
                      actorUser: null,
                      targetType: "partner",
                      targetId: partner.id,
                      metadata: {
                        type: { from: "AGENCY", to: "PRESS" },
                        email_domain: { changed: true },
                      },
                      createdAt: "2026-05-28T10:00:00.000Z",
                    },
                  },
                  {
                    cursor: "cursor-2",
                    node: {
                      id: "act_contact_primary",
                      type: "partner_contact.updated",
                      summary: partner.name,
                      eventId: null,
                      event: null,
                      actorType: "user",
                      actorLabel: "Alex Riley",
                      actorUserId: "user_alex",
                      actorUser: null,
                      targetType: "partner",
                      targetId: partner.id,
                      metadata: { isPrimary: { from: false, to: true } },
                      createdAt: "2026-05-27T12:00:00.000Z",
                    },
                  },
                ],
              },
            },
          }),
        ),
      ],
    },
  },
};

export const CreatePartner: Story = {
  args: {
    drawerRoute: { kind: "create" },
    partnerQuery: partnerQuery(null),
  },
};

export const EditPartner: Story = {
  args: {
    drawerRoute: { kind: "editPartner", partnerId: partner.id },
  },
};

export const AddContact: Story = {
  args: {
    drawerRoute: { kind: "createContact", partnerId: partner.id },
  },
};

export const EditContact: Story = {
  args: {
    drawerRoute: {
      kind: "editContact",
      partnerId: partner.id,
      contactId: "pcon_mara",
    },
  },
};

export const ArchivedPartner: Story = {
  args: {
    partnerQuery: partnerQuery(archivedPartner),
  },
};

export const Loading: Story = {
  args: {
    partnerQuery: {
      partner: null,
      fetching: true,
      error: undefined,
      refetch: fn(),
    },
  },
};

export const ErrorState: Story = {
  args: {
    partnerQuery: {
      partner: null,
      fetching: false,
      error: new CombinedError({
        networkError: new Error("Unable to load partner"),
      }),
      refetch: fn(),
    },
  },
};

export const NotFound: Story = {
  args: {
    partnerQuery: partnerQuery(null),
  },
};
