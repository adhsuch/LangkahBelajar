import { loginSchema } from "@langkahbelajar/shared";
import { useState } from "react";
import { Body, Button, ErrorNotice, Field, Screen, Title } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import type { AuthScreenProps } from "../navigation";
import { validate } from "../validation";

export function LoginScreen({ navigation }: AuthScreenProps<"Login">) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const result = validate(loginSchema, { email: email.trim(), password });
    setErrors(result.errors);
    if (!result.data) return;
    setBusy(true);
    setError(null);
    try {
      await login(result.data);
    } catch (caught) {
      setError(caught);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Selamat datang di LangkahBelajar</Title>
      <Body muted>Masuk sebagai pendamping untuk menyiapkan latihan anak dan melihat progresnya.</Body>
      <ErrorNotice error={error} />
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Field label="Kata sandi" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} />
      <Button label="Masuk" onPress={submit} busy={busy} />
      <Button label="Belum punya akun? Daftar" variant="quiet" onPress={() => navigation.navigate("Register")} disabled={busy} />
    </Screen>
  );
}
