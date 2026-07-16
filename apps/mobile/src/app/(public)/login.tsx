import { zodResolver } from "@hookform/resolvers/zod";
import { type LoginInput, loginInputSchema } from "@runsheet/validation";
import Constants from "expo-constants";
import { Link } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { loginWithPassword } from "@/auth/session-store";
import { AuthCard } from "@/features/auth/components/auth-card";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { isAppError, userMessage } from "@/lib/app-error";
import { deviceLabel } from "@/lib/device-label";
import { resetUrqlClient } from "@/lib/urql-client";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { FormError } from "@/ui/form-error";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { SecureField } from "@/ui/secure-field";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";

const appVersion = Constants.expoConfig?.version ?? "dev";
const envLabel =
  process.env.EXPO_PUBLIC_ENV_LABEL ?? (__DEV__ ? "Dev" : "Release");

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

  const fieldError = errors.email?.message ?? errors.password?.message ?? null;

  return (
    <Screen
      centered
      edges={["top", "left", "right", "bottom"]}
      footer={
        <AppText color="mutedText" style={styles.version} variant="caption">
          Runsheet {appVersion} · {envLabel}
        </AppText>
      }
      form
      maxContentWidth={CONTENT_MAX_WIDTH.auth}
      scroll
    >
      <AuthScreenHeader subtitle="Sign in to continue" title="Runsheet" />
      <AuthCard>
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              invalid={Boolean(errors.email)}
              keyboardType="email-address"
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              placeholder="Email"
              plain
              returnKeyType="next"
              value={field.value}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <SecureField
              accessibilityLabel="Password"
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              onSubmitEditing={submit}
              placeholder="Password"
              plain
              returnKeyType="go"
              toggle="text"
              value={field.value}
            />
          )}
        />
      </AuthCard>
      <FormError message={rootError ?? fieldError} />
      <View style={styles.submit}>
        <Button
          disabled={!isValid}
          label="Sign in"
          loading={isSubmitting}
          onPress={() => void submit()}
        />
      </View>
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
  link: { fontSize: 17, marginTop: 20, textAlign: "center" },
  offline: { marginTop: 12, textAlign: "center" },
  submit: { marginTop: 16 },
  version: { paddingBottom: 8, textAlign: "center" },
});
