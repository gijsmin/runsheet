type RoleCreateDraft = {
  name: string;
  description: string;
};

type RoleCreateValidationResult =
  | {
      ok: true;
      value: {
        name: string;
        description: string | null;
      };
    }
  | {
      ok: false;
      errorKey:
        | "roles.errors.roleNameInvalid"
        | "roles.errors.roleDescriptionTooLong";
    };

export const validateRoleCreateDraft = ({
  name,
  description,
}: RoleCreateDraft): RoleCreateValidationResult => {
  const trimmedName = name.trim();
  const trimmedDescription = description.trim();

  if (trimmedName.length < 1 || trimmedName.length > 60) {
    return { ok: false, errorKey: "roles.errors.roleNameInvalid" };
  }

  if (trimmedDescription.length > 500) {
    return { ok: false, errorKey: "roles.errors.roleDescriptionTooLong" };
  }

  return {
    ok: true,
    value: {
      name: trimmedName,
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
    },
  };
};
