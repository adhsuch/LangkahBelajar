import { DEFAULT_PREFERENCES, SKILL_CODES, childCreateSchema, type SkillCode } from "@langkahbelajar/shared";
import { useState } from "react";
import { Text, View } from "react-native";
import { Body, Button, Chip, ErrorNotice, Field, Screen, Title, styles } from "../components/ui";
import { SKILL_HINTS, SKILL_LABELS } from "../copy";
import type { MainScreenProps } from "../navigation";
import { ApiService } from "../services/ApiService";
import { space } from "../theme";
import { validate } from "../validation";

export function AddChildScreen({ navigation }: MainScreenProps<"AddChild">) {
  const [nickname, setNickname] = useState("");
  const [targets, setTargets] = useState<SkillCode[]>(["READING", "COUNTING"]);
  const [audioEnabled, setAudioEnabled] = useState(DEFAULT_PREFERENCES.audioEnabled);
  const [initialNotes, setInitialNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (code: SkillCode) => setTargets((current) => (current.includes(code) ? current.filter((item) => item !== code) : [...current, code]));

  async function submit() {
    const result = validate(childCreateSchema, { nickname, targets, preferences: { ...DEFAULT_PREFERENCES, audioEnabled }, initialNotes });
    setErrors(result.errors);
    if (!result.data) return;
    setBusy(true);
    setError(null);
    try {
      await ApiService.createChild(result.data);
      navigation.goBack();
    } catch (caught) {
      setError(caught);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Profil anak baru</Title>
      <Body muted>Tidak perlu nama lengkap atau diagnosis. Semua bisa diubah nanti.</Body>
      <ErrorNotice error={error} />
      <Field label="Nama panggilan" value={nickname} onChangeText={setNickname} error={errors.nickname} maxLength={30} />

      <View style={{ gap: space.sm }}>
        <Text style={styles.label}>Kemampuan yang ingin dilatih</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          {SKILL_CODES.map((code) => <Chip key={code} label={SKILL_LABELS[code]} selected={targets.includes(code)} onPress={() => toggle(code)} />)}
        </View>
        {targets.length > 0 && <Body muted>{targets.map((code) => `${SKILL_LABELS[code]}: ${SKILL_HINTS[code]}`).join(". ")}.</Body>}
        {errors.targets ? <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{errors.targets}</Text> : null}
      </View>

      <View style={{ gap: space.sm }}>
        <Text style={styles.label}>Instruksi dibacakan</Text>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <Chip label="Ya" selected={audioEnabled} onPress={() => setAudioEnabled(true)} />
          <Chip label="Tidak" selected={!audioEnabled} onPress={() => setAudioEnabled(false)} />
        </View>
      </View>

      <Field label="Catatan kemampuan awal (opsional)" value={initialNotes} onChangeText={setInitialNotes} error={errors.initialNotes} maxLength={500} multiline style={[styles.input, { minHeight: 96, textAlignVertical: "top", paddingTop: 12 }]} />
      <Body muted>Tulis yang terlihat sehari-hari. Jangan tulis data medis.</Body>
      <Button label="Simpan profil" onPress={submit} busy={busy} />
    </Screen>
  );
}
