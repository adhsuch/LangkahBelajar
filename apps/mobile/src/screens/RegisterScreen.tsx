import { registerSchema } from "@langkahbelajar/shared";
import { useState } from "react";
import { Body, Button, ErrorNotice, Field, Screen, Title } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import type { AuthScreenProps } from "../navigation";
import { validate } from "../validation";

export function RegisterScreen({ navigation }: AuthScreenProps<"Register">) {
  const { register } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const result = validate(registerSchema, { displayName, email: email.trim(), password });
    setErrors(result.errors);
    if (!result.data) return;
    setBusy(true);
    setError(null);
    try {
      await register(result.data);
    } catch (caught) {
      setError(caught);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Buat akun pendamping</Title>
      <Body muted>Untuk orang tua atau guru. Data anak cukup nama panggilan, tanpa diagnosis.</Body>
      <ErrorNotice error={error} />
      <Field label="Nama Anda" value={displayName} onChangeText={setDisplayName} error={errors.displayName} maxLength={60} autoComplete="name" />
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Kata sandi (minimal 10 karakter)" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry autoComplete="new-password" onSubmitEditing={submit} />
      <Button label="Daftar" onPress={submit} busy={busy} />
      <Button label="Sudah punya akun? Masuk" variant="quiet" onPress={() => navigation.goBack()} disabled={busy} />
    </Screen>
  );
}
