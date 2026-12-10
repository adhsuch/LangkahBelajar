import { SKILLS, SKILL_CODES, type SkillCode } from "@langkahbelajar/shared";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Body, Card, Chip, Empty, ErrorNotice, Loading, Notice, PartnerImage, Screen, Title, styles } from "../components/ui";
import { PROVIDER_LABELS, SKILL_LABELS, partnerOf } from "../copy";
import type { TabScreenProps } from "../navigation";
import { ApiService } from "../services/ApiService";
import { space } from "../theme";
import { useLoad } from "../useLoad";
import { materialText } from "../materialText";

const FORMAT_LABELS = { TEXT: "Bacaan", VISUAL: "Gambar", AUDIO: "Suara" };

/** "Kenal Budaya": destinations and events from partner groups, turned into learning material by the integration service. */
export function CultureScreen({ navigation }: TabScreenProps<"Culture">) {
  const [skill, setSkill] = useState<SkillCode>("READING");
  const [level, setLevel] = useState(1);
  const status = useLoad(() => ApiService.integrationStatus(), []);
  const catalog = useLoad(() => ApiService.materials(skill, level), [skill, level]);

  const partnerItems = (catalog.data?.materials ?? []).filter((item) => partnerOf(item.materialId));
  const providers = status.data?.integration.providers ?? [];
  const down = status.data && (!status.data.integration.reachable || providers.some((provider) => provider.lastError));

  function pickSkill(code: SkillCode) {
    setSkill(code);
    setLevel(1);
  }

  return (
    <Screen>
      <Title>Kenal Budaya</Title>
      <Body muted>Cerita destinasi dan kegiatan budaya dari kelompok mitra NusaJejak dan Senandika Sunyi, dilengkapi ringkasan Wikipedia, disiapkan sebagai bahan belajar.</Body>

      {status.data && !down && <Notice tone="good">Semua mitra terhubung: {providers.map((provider) => PROVIDER_LABELS[provider.name] ?? provider.name).join(", ")}.</Notice>}
      {down && <Notice tone="warn">Sebagian mitra sedang tidak bisa dihubungi. Aplikasi memakai materi tersimpan, dan progres tetap aman.</Notice>}
      {status.error ? <Notice tone="warn">Status mitra belum bisa diperiksa. Materi tetap dicoba dimuat.</Notice> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {SKILL_CODES.map((code) => <Chip key={code} label={SKILL_LABELS[code]} selected={skill === code} onPress={() => pickSkill(code)} />)}
      </ScrollView>
      {SKILLS[skill].maxLevel > 1 && (
        <View style={{ flexDirection: "row", gap: space.sm }}>
          {Array.from({ length: SKILLS[skill].maxLevel }, (_, index) => index + 1).map((value) => (
            <Chip key={value} label={`Tahap ${value}`} selected={level === value} onPress={() => setLevel(value)} />
          ))}
        </View>
      )}

      {catalog.data?.degraded && <Notice tone="warn">Mitra sedang tidak menjawab. Yang tampil adalah salinan tersimpan terakhir.</Notice>}
      <ErrorNotice error={catalog.error} onRetry={catalog.reload} />
      {catalog.loading && <Loading label="Mengambil materi dari mitra…" />}
      {!catalog.loading && catalog.data && partnerItems.length === 0 && (
        <Empty text={`Belum ada materi budaya untuk ${SKILL_LABELS[skill]} tahap ${level}. Coba kemampuan atau tahap lain.`} />
      )}
      {!catalog.loading &&
        partnerItems.map((item) => (
          <Card key={`${item.materialId}-${item.version}`} label={item.title} onPress={() => navigation.navigate("MaterialDetail", { material: item })}>
            {item.format === "VISUAL" && <PartnerImage uri={item.mediaUrl} style={{ width: "100%", height: 150, borderRadius: 10 }} />}
            <Text style={[styles.body, { fontWeight: "700" }]}>{item.title}</Text>
            {item.format === "TEXT" && <Text style={[styles.body, styles.muted]} numberOfLines={3}>{materialText(item.mediaUrl)}</Text>}
            <Text style={[styles.body, styles.muted]}>Sumber: {partnerOf(item.materialId)}. {FORMAT_LABELS[item.format]}, tahap {item.level}.</Text>
          </Card>
        ))}
    </Screen>
  );
}
