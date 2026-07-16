import { zodResolver } from "@hookform/resolvers/zod";
import {
  type RequestPasswordResetInput,
  requestPasswordResetInputSchema,
} from "@runsheet/validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { useMutation } from "urql";
import { AuthCard } from "@/features/auth/components/auth-card";
import { RequestPasswordReset } from "@/features/auth/graphql/operations";
import { fromCombinedError, userMessage } from "@/lib/app-error";
import { Button } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { FormError } from "@/ui/form-error";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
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
        <View style={styles.lifted}>
          <EmptyState
            detail="If an account exists for this address, a reset link has been sent."
            icon="checkmark"
            iconAccent
            title="Check your email"
          >
            <Button
              label="Back to sign in"
              onPress={() => router.replace("/login")}
            />
          </EmptyState>
        </View>
      </Screen>
    );
  }

  return (
    <Screen centered edges={["top", "left", "right", "bottom"]} form scroll>
      <View pointerEvents="box-none" style={styles.header}>
        <ScreenHeader
          leading={{
            backIcon: true,
            label: "Sign in",
            onPress: () => router.back(),
          }}
        />
      </View>
      <View style={[styles.center, styles.lifted]}>
        <View style={styles.column}>
          <AppText
            accessibilityRole="header"
            style={styles.title}
            variant="largeTitle"
          >
            Reset password
          </AppText>
          <AppText
            color="secondaryText"
            style={styles.subtitle}
            variant="secondaryBody"
          >
            Enter your email and we’ll send a reset link.
          </AppText>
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
                  onSubmitEditing={() => void submit()}
                  placeholder="Email"
                  plain
                  returnKeyType="send"
                  value={field.value}
                />
              )}
            />
          </AuthCard>
          <FormError message={rootError ?? errors.email?.message ?? null} />
          <View style={styles.submit}>
            <Button
              disabled={!isValid}
              label="Send reset link"
              loading={isSubmitting}
              onPress={() => void submit()}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: "center" },
  column: {
    alignSelf: "center",
    maxWidth: CONTENT_MAX_WIDTH.auth,
    width: "100%",
  },
  header: { left: 16, position: "absolute", right: 16, top: 8 },
  // Design sits the block at the optical upper-center, not the geometric one.
  lifted: { marginBottom: 240 },
  submit: { marginTop: 16 },
  subtitle: { marginBottom: 24, textAlign: "center" },
  title: { marginBottom: 8, textAlign: "center" },
});
