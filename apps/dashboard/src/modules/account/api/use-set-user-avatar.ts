import { useCallback } from "react";
import { useMutation } from "urql";
import { SetUserAvatarMutation } from "@/graphql/mutations/set-user-avatar";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Thin wrapper over `SetUserAvatarMutation`. Pass a `fileId` to attach
 * or replace the viewer's avatar, or `null` to unlink it. Returns the
 * refreshed `User` so graphcache normalizes the avatar everywhere it
 * is rendered (user-menu chip, account dialog identity, member lists).
 */
export const useSetUserAvatar = () => {
  const [result, executeMutation] = useMutation(SetUserAvatarMutation);

  const setAvatar = useCallback(
    (fileId: string | null) =>
      executeMutation({ fileId }).then(
        unwrapMutationPayload((data) => data?.setUserAvatar),
      ),
    [executeMutation],
  );

  return { error: result.error, fetching: result.fetching, setAvatar };
};
