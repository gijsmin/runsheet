import type {
  PartnerContactStatus as GraphQLPartnerContactStatus,
  PartnerStatus as GraphQLPartnerStatus,
  PartnerType as GraphQLPartnerType,
} from "@generated/resolvers";
import type {
  PartnerContactStatus,
  PartnerStatus,
  PartnerType,
} from "@runsheet/database";

/** Maps a persisted partner type (snake_case) to its GraphQL enum value. */
export const toGqlPartnerType = (type: PartnerType): GraphQLPartnerType => {
  switch (type) {
    case "artist":
      return "ARTIST";
    case "agency":
      return "AGENCY";
    case "crew_company":
      return "CREW_COMPANY";
    case "supplier":
      return "SUPPLIER";
    case "sponsor":
      return "SPONSOR";
    case "press":
      return "PRESS";
    case "security":
      return "SECURITY";
    case "hospitality":
      return "HOSPITALITY";
    case "volunteer_organization":
      return "VOLUNTEER_ORGANIZATION";
    case "other":
      return "OTHER";
  }
};

/** Maps a GraphQL partner type to its persisted (snake_case) value. */
export const fromGqlPartnerType = (type: GraphQLPartnerType): PartnerType => {
  switch (type) {
    case "ARTIST":
      return "artist";
    case "AGENCY":
      return "agency";
    case "CREW_COMPANY":
      return "crew_company";
    case "SUPPLIER":
      return "supplier";
    case "SPONSOR":
      return "sponsor";
    case "PRESS":
      return "press";
    case "SECURITY":
      return "security";
    case "HOSPITALITY":
      return "hospitality";
    case "VOLUNTEER_ORGANIZATION":
      return "volunteer_organization";
    case "OTHER":
      return "other";
  }
};

/** Maps a persisted partner status to its GraphQL enum value. */
export const toGqlPartnerStatus = (
  status: PartnerStatus,
): GraphQLPartnerStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};

/** Maps a GraphQL partner status to its persisted value. */
export const fromGqlPartnerStatus = (
  status: GraphQLPartnerStatus,
): PartnerStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "ARCHIVED":
      return "archived";
  }
};

/** Maps a persisted partner-contact status to its GraphQL enum value. */
export const toGqlPartnerContactStatus = (
  status: PartnerContactStatus,
): GraphQLPartnerContactStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};
