import { zodResolver } from "@hookform/resolvers/zod";
import {
  type RequestPasswordResetInput,
  requestPasswordResetInputSchema,
} from "@runsheet/validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet } from "react-native";
import { useMutation } from "urql";
import { AuthScreenHeader } from "@/features/auth/components/auth-screen-header";
import { RequestPasswordReset } from "@/features/auth/graphql/operations";
import { fromCombinedError, userMessage } from "@/lib/app-error";
import { Button } from "@/ui/button";
import { FormField } from "@/ui/form-field";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { AppText } from "@/ui/text";
import { TextField } from "@/ui/text-field";

// Expo Router requires default exports for route files.
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [rootError, setRootError] = useState<string | null>(null);
  const [, requestReset] = useMutation(RequestPasswordReset);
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
    setRootError(null);
    const result = await requestReset({ input });
    if (result.error) {
      setRootError(userMessage(fromCombinedError(result.error)));
      return;
    }
    setSubmitted(true);
  });

  if (submitted) {
    return (
      <Screen
        centered
        edges={["top", "left", "right", "bottom"]}
        maxContentWidth={CONTENT_MAX_WIDTH.auth}
      >
        <AuthScreenHeader title="Check your email" />
        <AppText color="secondaryText" style={styles.neutral}>
          If an account exists for that address, a password reset link is on its
          way.
        </AppText>
        <Button
          label="Back to sign in"
          onPress={() => router.replace("/login")}
          variant="secondary"
        />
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
      <AuthScreenHeader title="Reset your password" />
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
              onSubmitEditing={() => void submit()}
              returnKeyType="send"
              value={field.value}
            />
          </FormField>
        )}
      />
      <Button
        disabled={!isValid}
        label="Send reset link"
        loading={isSubmitting}
        onPress={() => void submit()}
      />
      {rootError ? (
        <AppText accessibilityLiveRegion="polite" color="destructive">
          {rootError}
        </AppText>
      ) : null}
      <Button
        label="Back to sign in"
        onPress={() => router.back()}
        variant="ghost"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  neutral: { marginBottom: 24, textAlign: "center" },
});
