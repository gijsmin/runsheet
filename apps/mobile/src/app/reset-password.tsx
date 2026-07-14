import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet } from "react-native";
import { useMutation } from "urql";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { ResetPassword } from "@/features/auth/graphql/operations";
import {
  isExpiredOrInvalidTokenError,
  type ResetPasswordFormValues,
  resetPasswordFormSchema,
} from "@/features/auth/lib/reset-password-form";
import { fromCombinedError, userMessage } from "@/lib/app-error";
import { Button } from "@/ui/button";
import { FormField } from "@/ui/form-field";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { SecureField } from "@/ui/secure-field";
import { AppText } from "@/ui/text";

type ScreenState = "form" | "success" | "expired";

// Reachable via runsheet://reset-password?token=… — lives outside the
// (public) auth guard so the deep link also works while signed in.
// Expo Router requires default exports for route files.
export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [screenState, setScreenState] = useState<ScreenState>("form");
  const [rootError, setRootError] = useState<string | null>(null);
  const [, resetPassword] = useMutation(ResetPassword);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    mode: "onTouched",
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const submit = handleSubmit(async (values) => {
    if (!token) return;
    setRootError(null);
    const result = await resetPassword({
      input: { token, newPassword: values.newPassword },
    });
    if (result.error) {
      const appError = fromCombinedError(result.error);
      if (isExpiredOrInvalidTokenError(appError)) {
        setScreenState("expired");
        return;
      }
      setRootError(userMessage(appError));
      return;
    }
    setScreenState("success");
  });

  if (!token || screenState === "expired") {
    return (
      <Screen
        centered
        edges={["top", "left", "right", "bottom"]}
        maxContentWidth={CONTENT_MAX_WIDTH.auth}
      >
        <AuthScreenHeader title="Link no longer valid" />
        <AppText color="secondaryText" style={styles.copy}>
          This password reset link is invalid or has expired. Request a new one
          to continue.
        </AppText>
        <Button
          label="Request a new link"
          onPress={() => router.replace("/forgot-password")}
        />
        <Button
          label="Back to sign in"
          onPress={() => router.replace("/")}
          variant="ghost"
        />
      </Screen>
    );
  }

  if (screenState === "success") {
    return (
      <Screen
        centered
        edges={["top", "left", "right", "bottom"]}
        maxContentWidth={CONTENT_MAX_WIDTH.auth}
      >
        <AuthScreenHeader title="Password updated" />
        <AppText color="secondaryText" style={styles.copy}>
          Sign in with your new password.
        </AppText>
        <Button label="Back to sign in" onPress={() => router.replace("/")} />
      </Screen>
    );
  }

  return (
    <Screen
      centered
      edges={["top", "left", "right", "bottom"]}
      form
      maxContentWidth={CONTENT_MAX_WIDTH.auth}
      scroll
    >
      <AuthScreenHeader title="Choose a new password" />
      <Controller
        control={control}
        name="newPassword"
        render={({ field }) => (
          <FormField error={errors.newPassword?.message} label="New password">
            <SecureField
              accessibilityLabel="New password"
              autoComplete="new-password"
              invalid={Boolean(errors.newPassword)}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="next"
              value={field.value}
            />
          </FormField>
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field }) => (
          <FormField
            error={errors.confirmPassword?.message}
            label="Confirm password"
          >
            <SecureField
              accessibilityLabel="Confirm password"
              autoComplete="new-password"
              invalid={Boolean(errors.confirmPassword)}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
              value={field.value}
            />
          </FormField>
        )}
      />
      {rootError ? (
        <AppText
          accessibilityLiveRegion="polite"
          color="destructive"
          style={styles.rootError}
        >
          {rootError}
        </AppText>
      ) : null}
      <Button
        disabled={!isValid}
        label="Update password"
        loading={isSubmitting}
        onPress={() => void submit()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  copy: { marginBottom: 24, textAlign: "center" },
  rootError: { marginBottom: 12 },
});
