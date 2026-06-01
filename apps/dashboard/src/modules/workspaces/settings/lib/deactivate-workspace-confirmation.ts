export const isWorkspaceDeactivateConfirmationValid = (
  workspaceName: string,
  confirmationValue: string,
): boolean =>
  confirmationValue.trim().toLocaleLowerCase() ===
  workspaceName.toLocaleLowerCase();
