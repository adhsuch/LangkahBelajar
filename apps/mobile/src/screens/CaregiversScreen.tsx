import { shareChildSchema } from "@langkahbelajar/shared";
import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Body, Button, Card, Chip, ErrorNotice, Field, Loading, Notice, Screen, Title, styles } from "../components/ui";
import type { MainScreenProps } from "../navigation";
import { ApiService } from "../services/ApiService";
import type { Caregiver } from "../types";
import { useLoad } from "../useLoad";
import { validate } from "../validation";

const ROLE_LABELS = { PARENT: "Orang tua", TEACHER: "Guru" } as const;

/** Who accompanies a child: the owner shares and removes access, anyone else may leave. */
export function CaregiversScreen({ route, navigation }: MainScreenProps<"Caregivers">) {
  const { childId, nickname, isOwner } = route.params;
  const list = useLoad(() => ApiService.caregivers(childId), [childId]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"PARENT" | "TEACHER">("TEACHER");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError(null);
    setSaved("");
    try {
      await action();
      setSaved(message);
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  function share() {
    const result = validate(shareChildSchema, { email, role });
    setFieldError(result.errors.email);
    if (!result.data) return;
    const input = result.data;
    void run(async () => {
      await ApiService.shareChild(childId, input);
      setEmail("");
      await list.reload();
    }, "Akses pendamping ditambahkan.");
  }

  function remove(caregiver: Caregiver) {
    const leaving = caregiver.isYou;
    Alert.alert(
      leaving ? "Berhenti mendampingi?" : "Cabut akses?",
      leaving ? `Anda tidak akan bisa melihat progres ${nickname} lagi.` : `${caregiver.displayName} tidak akan bisa melihat progres ${nickname} lagi.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: leaving ? "Berhenti" : "Cabut",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              await ApiService.removeCaregiver(childId, caregiver.id);
              if (leaving) navigation.goBack();
              else await list.reload();
            }, "Akses pendamping dicabut."),
        },
      ],
    );
  }

  return (
    <Screen>
      <Title>Pendamping {nickname}</Title>
      <Body muted>Orang tua dan guru melihat progres, catatan, dan ringkasan sesi yang sama.</Body>
      <ErrorNotice error={error ?? list.error} onRetry={list.error ? list.reload : undefined} />
      {saved !== "" && <Notice tone="good">{saved}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.data?.caregivers.map((caregiver) => (
        <Card key={caregiver.id}>
          <Text style={[styles.body, { fontWeight: "700" }]}>{caregiver.displayName}{caregiver.isYou ? " (Anda)" : ""}</Text>
          <Text style={[styles.body, styles.muted]}>{ROLE_LABELS[caregiver.role]}{caregiver.isOwner ? ", pemilik profil" : ""}</Text>
          {!caregiver.isOwner && (isOwner || caregiver.isYou) && (
            <Button label={caregiver.isYou ? "Berhenti mendampingi" : "Cabut akses"} variant="quiet" disabled={busy} onPress={() => remove(caregiver)} />
          )}
        </Card>
      ))}
      {isOwner && (
        <Card>
          <Text style={[styles.body, { fontWeight: "700" }]}>Tambah pendamping</Text>
          <Body muted>Ajak guru atau orang tua lain. Mereka perlu punya akun lebih dulu.</Body>
          <Field label="Email pendamping" value={email} onChangeText={setEmail} error={fieldError} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip label="Guru" selected={role === "TEACHER"} onPress={() => setRole("TEACHER")} />
            <Chip label="Orang tua" selected={role === "PARENT"} onPress={() => setRole("PARENT")} />
          </View>
          <Button label="Tambahkan pendamping" disabled={busy} busy={busy} onPress={share} />
        </Card>
      )}
    </Screen>
  );
}
