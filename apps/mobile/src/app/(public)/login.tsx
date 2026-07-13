import { zodResolver } from "@hookform/resolvers/zod";
import { type LoginInput, loginInputSchema } from "@runsheet/validation";
import { Link } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { loginWithPassword } from "@/auth/session-store";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { isAppError, userMessage } from "@/lib/app-error";
import { deviceLabel } from "@/lib/device-label";
import { resetUrqlClient } from "@/lib/urql-client";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetFormField } from "@/ui/runsheet-form-field";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSecureField } from "@/ui/runsheet-secure-field";
import { RunsheetTextField } from "@/ui/runsheet-text-field";

// Expo Router requires default exports for route files.
export default function LoginScreen() {
  const { theme } = useTheme();
  const { refetchBootstrap } = useAuth();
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
        isAppError(cause) ? userMessage(cause) : "Something went wrong",
      );
    }
  });

  return (
    <RunsheetScreen form scroll>
      <View style={styles.spacer} />
      <AuthScreenHeader title="Sign in to Runsheet" />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <RunsheetFormField error={errors.email?.message} label="Email">
            <RunsheetTextField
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
          </RunsheetFormField>
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <RunsheetFormField error={errors.password?.message} label="Password">
            <RunsheetSecureField
              accessibilityLabel="Password"
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              onSubmitEditing={submit}
              returnKeyType="go"
              value={field.value}
            />
          </RunsheetFormField>
        )}
      />
      {rootError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.rootError, { color: theme.colors.destructive }]}
        >
          {rootError}
        </Text>
      ) : null}
      <RunsheetButton
        disabled={!isValid}
        label="Sign in"
        loading={isSubmitting}
        onPress={() => void submit()}
      />
      <Link
        href="/forgot-password"
        style={[styles.link, { color: theme.colors.accentText }]}
      >
        Forgot password?
      </Link>
    </RunsheetScreen>
  );
}

const styles = StyleSheet.create({
  link: { marginTop: 20, textAlign: "center" },
  rootError: { marginBottom: 12 },
  spacer: { height: 48 },
});
