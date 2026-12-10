import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Body, Button, Card, Empty, ErrorNotice, Loading, Notice, Screen, Title, styles } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import type { TabScreenProps } from "../navigation";
import { ApiService } from "../services/ApiService";
import { SKILL_LABELS } from "../copy";
import type { Child } from "../types";
import { useLoad } from "../useLoad";

export function ChildrenScreen({ navigation }: TabScreenProps<"Children">) {
  const { user } = useAuth();
  const list = useLoad(() => ApiService.dashboard(), []);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  // Reload when returning from "Tambah anak" or from a finished session.
  useEffect(() => navigation.addListener("focus", () => void list.reload()), [navigation, list.reload]);

  async function startPractice(child: Child) {
    setStarting(child.id);
    setError(null);
    try {
      const open = (await ApiService.resumableSession(child.id)).session;
      const session = open ?? (await ApiService.createSession(child.id, (await ApiService.routine(child.id)).routine.durationMinutes)).session;
      navigation.navigate("Session", { sessionId: session.id, nickname: child.nickname });
    } catch (caught) {
      setError(caught);
    } finally {
      setStarting(null);
    }
  }

  const children = list.data?.children ?? [];
  return (
    <Screen>
      <Title>Halo, {user?.displayName}</Title>
      <Body muted>Siapa yang belajar hari ini? Ringkasan 7 hari terakhir ada di setiap kartu. Serahkan ponsel ke anak setelah menekan Mulai latihan.</Body>
      <ErrorNotice error={list.error} onRetry={list.reload} />
      <ErrorNotice error={error} />
      {list.loading && !list.data && <Loading />}
      {list.data && children.length === 0 && (
        <Empty text="Belum ada profil anak. Cukup nama panggilan dan kemampuan yang ingin dilatih." action={<Button label="Buat profil anak" variant="accent" onPress={() => navigation.navigate("AddChild")} />} />
      )}
      {children.map((child) => (
        <Card key={child.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={[styles.title, { fontSize: 22 }]}>{child.nickname}</Text>
            <Text style={[styles.body, styles.muted]}>{child.role === "TEACHER" ? "Guru" : "Orang tua"}{child.isSample ? ", contoh" : ""}</Text>
          </View>
          <Text style={[styles.body, styles.muted]}>
            {child.sessionsLast7Days} sesi dalam 7 hari.{" "}
            {child.lastSessionAt ? `Terakhir ${new Date(child.lastSessionAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}.` : "Belum ada sesi."}
          </Text>
          {child.skills.some((skill) => skill.status === "NEXT_STAGE_OFFERED") && (
            <Notice tone="good">Siap naik tahap: {child.skills.filter((skill) => skill.status === "NEXT_STAGE_OFFERED").map((skill) => SKILL_LABELS[skill.skillCode]).join(", ")}</Notice>
          )}
          {child.sessionsLast7Days === 0 && <Notice tone="warn">Belum latihan minggu ini</Notice>}
          <Button label={starting === child.id ? "Menyiapkan…" : "Mulai latihan"} variant="accent" busy={starting === child.id} disabled={starting !== null} onPress={() => startPractice(child)} />
          <Button label="Lihat progres" variant="quiet" onPress={() => navigation.navigate("Progress", { childId: child.id })} />
          <Button label="Pendamping" variant="quiet" onPress={() => navigation.navigate("Caregivers", { childId: child.id, nickname: child.nickname, isOwner: child.isOwner })} />
        </Card>
      ))}
      {children.length > 0 && <Button label="Tambah anak" variant="quiet" onPress={() => navigation.navigate("AddChild")} />}
    </Screen>
  );
}
