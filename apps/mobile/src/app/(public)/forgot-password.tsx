import { zodResolver } from "@hookform/resolvers/zod";
import {
  type RequestPasswordResetInput,
  requestPasswordResetInputSchema,
} from "@runsheet/validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { useMutation } from "urql";
import { MobileRequestPasswordReset } from "@/features/auth/graphql/operations";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetFormField } from "@/ui/runsheet-form-field";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetTextField } from "@/ui/runsheet-text-field";

// Expo Router requires default exports for route files.
export default function ForgotPasswordScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [, requestReset] = useMutation(MobileRequestPasswordReset);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm<RequestPasswordResetInput>({
    resolver: zodResolver(requestPasswordResetInputSchema),
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  const submit = handleSubmit(async (input) => {
    // Enumeration-safe by design: the server always reports success, and so
    // does this screen — even on transport errors we show the neutral state.
    await requestReset({ input });
    setSubmitted(true);
  });

  if (submitted) {
    return (
      <RunsheetScreen>
        <View style={styles.spacer} />
        <AuthScreenHeader title="Check your email" />
        <Text style={[styles.neutral, { color: theme.colors.secondaryText }]}>
          If an account exists for that address, a password reset link is on its
          way.
        </Text>
        <RunsheetButton
          label="Back to sign in"
          onPress={() => router.replace("/login")}
          variant="secondary"
        />
      </RunsheetScreen>
    );
  }

  return (
    <RunsheetScreen form scroll>
      <View style={styles.spacer} />
      <AuthScreenHeader title="Reset your password" />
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
              onSubmitEditing={() => void submit()}
              returnKeyType="send"
              value={field.value}
            />
          </RunsheetFormField>
        )}
      />
      <RunsheetButton
        disabled={!isValid}
        label="Send reset link"
        loading={isSubmitting}
        onPress={() => void submit()}
      />
      <RunsheetButton
        label="Back to sign in"
        onPress={() => router.back()}
        variant="ghost"
      />
    </RunsheetScreen>
  );
}

const styles = StyleSheet.create({
  neutral: { marginBottom: 24, textAlign: "center" },
  spacer: { height: 48 },
});
