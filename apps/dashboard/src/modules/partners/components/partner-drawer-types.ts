import type {
  PartnerDetailRecord,
  usePartnerDetail,
} from "@/modules/partners/api/use-partner-detail";

export type PartnerContactRecord = PartnerDetailRecord["contacts"][number];

export type PartnerDrawerTab = "details" | "contacts" | "activity";

export type PartnerDrawerCallbacks = {
  onClose: () => void;
  onOpenTab: (partnerId: string, tab: PartnerDrawerTab) => void;
  onOpenEdit: (partnerId: string) => void;
  onOpenCreateContact: (partnerId: string) => void;
  onOpenEditContact: (partnerId: string, contactId: string) => void;
  onCreated: (partnerId: string) => void;
  onChanged: () => void;
};

export type PartnerDetailQuery = ReturnType<typeof usePartnerDetail>;
