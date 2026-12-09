import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Body, Button, Card, Chip, Empty, ErrorNotice, Loading, Notice, Screen, Title, styles } from "../components/ui";
import { SKILL_LABELS, STAGE_LABELS } from "../copy";
import type { TabScreenProps } from "../navigation";
import { ApiService } from "../services/ApiService";
import { colors, space } from "../theme";
import type { SkillProgress } from "../types";
import { useLoad } from "../useLoad";

function StageDots({ skill }: { skill: SkillProgress }) {
  return (
    <View style={{ flexDirection: "row", gap: space.xs }} accessible accessibilityLabel={`Tahap ${skill.currentLevel} dari ${skill.maxLevel}`}>
      {Array.from({ length: skill.maxLevel }, (_, index) => (
        <View key={index} style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: index < skill.currentLevel ? colors.nila500 : colors.nila100 }} />
      ))}
    </View>
  );
}

export function ProgressScreen({ navigation, route }: TabScreenProps<"Progress">) {
  const children = useLoad(() => ApiService.children(), []);
  const [childId, setChildId] = useState<string | null>(null);
  const list = children.data?.children ?? [];
  const selected = list.find((child) => child.id === (route.params?.childId ?? childId)) ?? list[0];
  const progress = useLoad(() => (selected ? ApiService.progress(selected.id) : Promise.resolve(null)), [selected?.id]);

  useEffect(() => navigation.addListener("focus", () => void progress.reload()), [navigation, progress.reload]);

  function pick(id: string) {
    setChildId(id);
    navigation.setParams({ childId: id });
  }

  const [reviewing, setReviewing] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<unknown>(null);

  async function review(skill: SkillProgress, decision: "ADVANCE" | "KEEP_PRACTICING") {
    if (!selected) return;
    setReviewing(skill.skillCode);
    setReviewError(null);
    try {
      progress.setData(await ApiService.reviewMastery(selected.id, skill.skillCode, decision));
    } catch (caught) {
      setReviewError(caught);
    } finally {
      setReviewing(null);
    }
  }

  const skills = (progress.data?.progress ?? []).filter((skill) => skill.isTarget);
  return (
    <Screen>
      <Title>Progres</Title>
      <Body muted>Setiap kemampuan dicatat terpisah. Ini catatan pendampingan, bukan diagnosis.</Body>
      <ErrorNotice error={children.error} onRetry={children.reload} />
      {children.loading && !children.data && <Loading />}
      {children.data && list.length === 0 && <Empty text="Belum ada profil anak." action={<Button label="Buat profil anak" variant="accent" onPress={() => navigation.navigate("AddChild")} />} />}
      {list.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {list.map((child) => <Chip key={child.id} label={child.nickname} selected={child.id === selected?.id} onPress={() => pick(child.id)} />)}
        </ScrollView>
      )}
      <ErrorNotice error={progress.error} onRetry={progress.reload} />
      <ErrorNotice error={reviewError} />
      {selected && progress.loading && !progress.data && <Loading />}
      {skills.map((skill) => (
        <Card key={skill.skillCode}>
          <Text style={[styles.body, { fontWeight: "700", fontSize: 19 }]}>{SKILL_LABELS[skill.skillCode]}</Text>
          <Body muted>Tahap {skill.currentLevel} dari {skill.maxLevel}: {STAGE_LABELS[skill.skillCode][skill.currentLevel - 1]}</Body>
          <StageDots skill={skill} />
          <Body>{Math.min(skill.independentSessions, skill.threshold)} dari {skill.threshold} sesi berhasil tanpa petunjuk atau contoh</Body>
          {skill.status === "NEXT_STAGE_OFFERED" && (
            <View style={{ gap: space.sm }}>
              <Notice>{selected?.nickname} berhasil mandiri di {skill.threshold} sesi berbeda. Lanjut ke tahap berikutnya?</Notice>
              <Button label="Lanjut ke tahap berikutnya" busy={reviewing === skill.skillCode} disabled={reviewing !== null} onPress={() => review(skill, "ADVANCE")} />
              <Button label="Latih tahap ini dulu" variant="quiet" disabled={reviewing !== null} onPress={() => review(skill, "KEEP_PRACTICING")} />
            </View>
          )}
          {skill.status === "FINAL_STAGE_REACHED" && <Notice tone="good">Tahap terakhir yang tersedia sudah dicapai.</Notice>}
        </Card>
      ))}
      {selected && progress.data && skills.length === 0 && <Empty text={`Belum ada kemampuan yang dipilih untuk ${selected.nickname}.`} />}
    </Screen>
  );
}
