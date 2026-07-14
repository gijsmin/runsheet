import { zodResolver } from "@hookform/resolvers/zod";
import { type LoginInput, loginInputSchema } from "@runsheet/validation";
import { Link } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { loginWithPassword } from "@/auth/session-store";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { isAppError, userMessage } from "@/lib/app-error";
import { deviceLabel } from "@/lib/device-label";
import { resetUrqlClient } from "@/lib/urql-client";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { FormField } from "@/ui/form-field";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { SecureField } from "@/ui/secure-field";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";

// Expo Router requires default exports for route files.
export default function LoginScreen() {
  const { theme } = useTheme();
  const { refetchBootstrap } = useAuth();
  const { deviceOnline } = useSyncStatus();
  const [rootError, setRootError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async (input) => {
    setRootError(null);
    const label = deviceLabel();
    try {
      await loginWithPassword({
        email: input.email,
        password: input.password,
        ...(label ? { deviceName: label } : {}),
      });
      resetUrqlClient();
      await refetchBootstrap();
    } catch (cause) {
      setRootError(
        isAppError(cause)
          ? userMessage(cause)
          : "Runsheet couldn't sign you in. Try again.",
      );
    }
  });

  return (
    <Screen
      centered
      edges={["top", "left", "right", "bottom"]}
      form
      maxContentWidth={CONTENT_MAX_WIDTH.auth}
      scroll
    >
      <AuthScreenHeader title="Sign in to Runsheet" />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <FormField error={errors.email?.message} label="Email">
            <TextField
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              invalid={Boolean(errors.email)}
              keyboardType="email-address"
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
        name="password"
        render={({ field }) => (
          <FormField error={errors.password?.message} label="Password">
            <SecureField
              accessibilityLabel="Password"
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              onSubmitEditing={submit}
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
        label="Sign in"
        loading={isSubmitting}
        onPress={() => void submit()}
      />
      {deviceOnline ? null : (
        <AppText color="secondaryText" style={styles.offline} variant="caption">
          You’re offline. Signing in needs a connection.
        </AppText>
      )}
      <Link
        href="/forgot-password"
        style={[styles.link, { color: theme.colors.accentText }]}
      >
        Forgot password?
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { marginTop: 20, textAlign: "center" },
  offline: { marginTop: 12, textAlign: "center" },
  rootError: { marginBottom: 12 },
});
