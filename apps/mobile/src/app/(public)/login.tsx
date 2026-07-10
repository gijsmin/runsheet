import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { loginWithPassword } from "@/auth/session-store";
import { deviceLabel } from "@/lib/device-label";
import { isAppError, userMessage } from "@/lib/app-error";

// Minimal functional screen — restyled with the Runsheet UI layer in phase 4.
// Expo Router requires default exports for route files.
export default function LoginScreen() {
  const { refetchBootstrap } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = email.trim().length > 3 && password.length > 0;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await loginWithPassword({
        email: email.trim(),
        password,
        ...(deviceLabel() ? { deviceName: deviceLabel() as string } : {}),
      });
      await refetchBootstrap();
    } catch (cause) {
      setError(isAppError(cause) ? userMessage(cause) : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Runsheet</Text>
      <TextInput
        accessibilityLabel="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="Email"
        style={styles.input}
        value={email}
      />
      <TextInput
        accessibilityLabel="Password"
        autoComplete="current-password"
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        style={styles.input}
        value={password}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={!canSubmit || submitting}
        onPress={submit}
        style={styles.button}
      >
        <Text style={styles.buttonLabel}>
          {submitting ? "Signing in…" : "Sign in"}
        </Text>
      </Pressable>
      <Link href="/forgot-password" style={styles.link}>
        Forgot password?
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#4f5bc4",
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
    marginTop: 8,
  },
  buttonLabel: { color: "#ffffff", fontWeight: "600" },
  container: { flex: 1, gap: 12, justifyContent: "center", padding: 24 },
  error: { color: "#c2362f" },
  input: {
    borderColor: "rgba(0,0,0,0.14)",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  link: { color: "#4f5bc4", marginTop: 12, textAlign: "center" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 12 },
});
