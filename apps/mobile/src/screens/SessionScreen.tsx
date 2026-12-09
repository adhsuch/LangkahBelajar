// Ruang Anak: one learning session, step by step. Ported from apps/web/src/pages/session.tsx.
import type { Answer, Support } from "@langkahbelajar/shared";
import { useEffect, useRef, useState } from "react";
import { BackHandler, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Body, Button, ErrorNotice, Loading, Notice, Title, styles as ui } from "../components/ui";
import { REASON_LABELS, SKILL_LABELS } from "../copy";
import { materialText } from "../materialText";
import type { MainScreenProps } from "../navigation";
import { ApiError, ApiService, newIdempotencyKey } from "../services/ApiService";
import { ChoiceResponse, CountBoard, DoneResponse, OrderResponse, StepStrip, TraceResponse, countableObjects } from "../session/responses";
import { speak } from "../speech";
import { colors, radius, space } from "../theme";
import type { LearningSession, SessionStep } from "../types";
import { useLoad } from "../useLoad";

const HOLD_MS = 2000;
const STEP_LABELS = { START: "Mulai", BREAK: "Istirahat", FINISH: "Selesai" };
const stepLabel = (step: SessionStep) => (step.kind === "PRACTICE" ? (step.activity?.title ?? `${SKILL_LABELS[step.skillCode!]} ditunda`) : STEP_LABELS[step.kind]);

/** Leaving Ruang Anak takes a 2-second hold or typing KELUAR, so a child cannot leave by accident. */
function ExitGate({ onExit, askOpen, setAskOpen }: { onExit: () => void; askOpen: boolean; setAskOpen: (open: boolean) => void }) {
  const [typed, setTyped] = useState("");
  const close = () => { setAskOpen(false); setTyped(""); };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Keluar, khusus pendamping. Tahan 2 detik." delayLongPress={HOLD_MS} onLongPress={onExit} onPress={() => setAskOpen(true)} style={s.exit}>
        <Text style={s.exitText}>Keluar</Text>
      </Pressable>
      <Modal visible={askOpen} transparent animationType="fade" onRequestClose={close}>
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <Title>Untuk pendamping</Title>
            <Body>Tahan tombol Keluar selama 2 detik, atau ketik KELUAR di bawah.</Body>
            <TextInput accessibilityLabel="Ketik KELUAR" autoCapitalize="characters" autoCorrect={false} value={typed} onChangeText={setTyped} style={ui.input} />
            <Button label="Keluar dari Ruang Anak" disabled={typed.trim().toUpperCase() !== "KELUAR"} onPress={() => { close(); onExit(); }} />
            <Button label="Batal" variant="quiet" onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}

function StepDots({ session }: { session: LearningSession }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, flex: 1 }} accessible accessibilityLabel="Langkah sesi">
      {session.steps.map((step) => (
        <View
          key={step.id}
          style={{
            flex: 1,
            height: 10,
            borderRadius: 5,
            backgroundColor: step.id === session.currentStepId ? colors.coral400 : step.status === "COMPLETED" ? colors.nila500 : step.status === "PENDING" ? colors.nila100 : colors.slate200,
          }}
        />
      ))}
    </View>
  );
}

export function SessionScreen({ navigation, route }: MainScreenProps<"Session">) {
  const { sessionId, nickname } = route.params;
  const loaded = useLoad(() => ApiService.session(sessionId).then((r) => r.session), [sessionId]);
  const session = loaded.data;
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [arrived, setArrived] = useState<SessionStep | null>(null);
  const [askOpen, setAskOpen] = useState(false);

  // The Android back button opens the caregiver gate instead of leaving.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { setAskOpen(true); return true; });
    return () => subscription.remove();
  }, []);

  async function run(action: () => Promise<{ session: LearningSession }>) {
    setBusy(true);
    setError(null);
    try {
      loaded.setData((await action()).session);
    } catch (caught) {
      setError(caught);
      await ApiService.session(sessionId).then((r) => loaded.setData(r.session)).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    if (session?.status === "IN_PROGRESS") await ApiService.transition(sessionId, "pause").catch(() => undefined);
    navigation.goBack();
  }

  async function later() {
    if (session?.status === "PAUSED" || session?.status === "PLANNED") await ApiService.transition(sessionId, "stop").catch(() => undefined);
    navigation.goBack();
  }

  if (!session) {
    return (
      <SafeAreaView style={s.screen}>
        {loaded.error ? <View style={{ padding: space.lg, gap: space.md }}><ErrorNotice error={loaded.error} onRetry={loaded.reload} /><Button label="Kembali" variant="quiet" onPress={() => navigation.goBack()} /></View> : <Loading label="Menyiapkan sesi…" />}
      </SafeAreaView>
    );
  }

  const transition = (action: "pause" | "resume") => run(() => ApiService.transition(session.id, action));
  const advance = () => run(() => ApiService.advance(session.id, session.currentStepId!));
  const refresh = () => run(() => ApiService.session(session.id));
  const begin = () =>
    run(async () => {
      const started = await ApiService.transition(session.id, "start");
      return ApiService.advance(session.id, started.session.currentStepId!);
    });

  const step = session.steps.find((candidate) => candidate.id === session.currentStepId);

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.top}>
        <ExitGate onExit={leave} askOpen={askOpen} setAskOpen={setAskOpen} />
        <StepDots session={session} />
        {session.status === "IN_PROGRESS" && (
          <Pressable accessibilityRole="button" accessibilityLabel="Jeda" disabled={busy} onPress={() => transition("pause")} style={s.exit}>
            <Text style={s.exitText}>Jeda</Text>
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={s.main} keyboardShouldPersistTaps="handled">
        <ErrorNotice error={error} />
        {session.status === "PLANNED" && (
          <View style={s.center}>
            <Title>{session.type === "STARTER" ? "Aktivitas awal" : `Halo, ${nickname}! Hari ini kita akan`}</Title>
            {session.steps.map((item) => <Body key={item.id} muted={item.status === "POSTPONED"}>• {stepLabel(item)}</Body>)}
            {session.steps.some((item) => item.status === "POSTPONED") && <Notice>Sebagian aktivitas ditunda karena belum bisa dimuat. Progres tetap aman.</Notice>}
            <Button label="Mulai" variant="accent" busy={busy} onPress={begin} />
            <Button label="Nanti saja" variant="quiet" disabled={busy} onPress={later} />
          </View>
        )}
        {(session.status === "PAUSED" || session.status === "STOPPED") && (
          <View style={s.center}>
            <Title>{session.status === "PAUSED" ? "Pipit menunggu di sini" : "Sesi disimpan"}</Title>
            <Body>Jawabanmu aman. Lanjutkan kapan saja.</Body>
            <Button label="Lanjutkan" variant="accent" busy={busy} onPress={() => transition("resume")} />
            <Button label="Selesai dulu" variant="quiet" disabled={busy} onPress={later} />
          </View>
        )}
        {session.status === "COMPLETED" && (
          <View style={s.center}>
            <Title>Sesi selesai</Title>
            <Body>Terima kasih sudah belajar hari ini, {nickname}.</Body>
            <Body muted>Dilatih: {[...new Set(session.steps.filter((item) => item.status === "COMPLETED" && item.skillCode).map((item) => SKILL_LABELS[item.skillCode!]))].join(", ") || "-"}</Body>
            <Button label="Kembali ke pendamping" variant="accent" onPress={() => navigation.goBack()} />
          </View>
        )}
        {session.status === "IN_PROGRESS" && arrived && (
          <View style={s.center} accessibilityLiveRegion="polite">
            <Title>Bagus, satu langkah lagi!</Title>
            <Body>Jawabanmu sudah tersimpan.</Body>
            <Button label="Lanjut" variant="accent" onPress={() => { const stale = session.currentStepId === arrived.id; setArrived(null); if (stale) void refresh(); }} />
          </View>
        )}
        {session.status === "IN_PROGRESS" && !arrived && step?.kind === "PRACTICE" && (
          <PracticeStep key={step.id} step={step} session={session} busy={busy} onCorrect={() => { setArrived(step); void refresh(); }} onSkip={advance} />
        )}
        {session.status === "IN_PROGRESS" && !arrived && step?.kind === "BREAK" && <BreakStep key={step.id} onDone={advance} busy={busy} />}
        {session.status === "IN_PROGRESS" && !arrived && step?.kind === "FINISH" && (
          <View style={s.center}>
            <Title>Hampir sampai</Title>
            <Button label="Selesaikan sesi" variant="accent" busy={busy} onPress={advance} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function BreakStep({ onDone, busy }: { onDone: () => void; busy: boolean }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  const clock = left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <View style={s.center}>
      <Title>Waktunya istirahat</Title>
      <Body>Regangkan badan atau minum air.</Body>
      {left === null ? (
        <View style={{ flexDirection: "row", gap: space.sm }}>
          {[1, 2, 3].map((minutes) => <Button key={minutes} label={`${minutes} menit`} variant="quiet" onPress={() => setLeft(minutes * 60)} />)}
        </View>
      ) : (
        <Text style={s.clock} accessibilityLabel={left > 0 ? `Sisa ${clock}` : "Istirahat selesai"}>{left > 0 ? clock : "Selesai"}</Text>
      )}
      <Button label="Lanjut belajar" variant="accent" busy={busy} onPress={onDone} />
    </View>
  );
}

function PracticeStep({ step, session, busy, onCorrect, onSkip }: { step: SessionStep; session: LearningSession; busy: boolean; onCorrect: () => void; onSkip: () => void }) {
  const activity = step.activity!;
  const { preferences } = session.profileSnapshot;
  const first = activity.steps[0]!;
  // Counting objects and "gambar ini" pictures are the question itself, so the visual-cue setting cannot hide them.
  const visualIsContent = step.skillCode === "COUNTING" || /gambar/i.test(first.instruction);
  const showVisual = Boolean(first.visual) && (visualIsContent || preferences.visualCues);
  const objects = step.skillCode === "COUNTING" ? countableObjects(first.visual) : [];
  const [support, setSupport] = useState<Support[]>(showVisual && !visualIsContent ? ["VISUAL_CUE"] : []);
  const [panel, setPanel] = useState<"hint" | "example" | "material" | null>(null);
  const [retry, setRetry] = useState(false);
  const [round, setRound] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  // Keeps the key across a failed send, so a retry cannot record the same answer twice.
  const pending = useRef<{ answer: Answer; supportUsed: Support[]; key: string } | null>(null);

  const use = (item: Support) => setSupport((current) => (current.includes(item) ? current : [...current, item]));
  const say = (text: string) => { if (speak(text)) use("AUDIO"); };
  const steps = activity.steps.map((item) => item.instruction);
  const instruction = steps.join(" ");

  async function send(answer?: Answer) {
    if (answer) pending.current = { answer, supportUsed: support, key: newIdempotencyKey() };
    if (!pending.current) return;
    setSending(true);
    setError(null);
    try {
      const { result } = await ApiService.submitResult(session.id, step.id, { answer: pending.current.answer, supportUsed: pending.current.supportUsed }, pending.current.key);
      pending.current = null;
      if (result.isCorrect) onCorrect();
      else setRetry(true);
    } catch (caught) {
      // Only a lost connection leaves the outcome unknown. The server has rejected anything else.
      if (!(caught instanceof ApiError && caught.status === 0)) pending.current = null;
      setError(caught);
    } finally {
      setSending(false);
    }
  }

  if (retry) {
    return (
      <View style={s.center} accessibilityLiveRegion="polite">
        <Title>Coba lagi, yuk</Title>
        <Body>Pelan-pelan saja. Kamu juga boleh lanjut dulu.</Body>
        <Button label="Coba lagi" variant="accent" onPress={() => { setRetry(false); setRound(round + 1); }} />
        <Button label="Lanjut dulu" variant="quiet" disabled={busy} onPress={onSkip} />
      </View>
    );
  }

  const disabled = busy || sending || Boolean(pending.current);
  const response = activity.response;
  const materialBody = step.material ? materialText(step.material.mediaUrl) : null;
  const big = preferences.textSize === "XLARGE" ? 32 : preferences.textSize === "LARGE" ? 28 : 24;

  return (
    <View style={{ gap: space.lg }}>
      <Text style={s.skill}>{SKILL_LABELS[step.skillCode!]}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        {preferences.audioEnabled && (
          <Pressable accessibilityRole="button" accessibilityLabel="Dengar instruksi" onPress={() => { if (speak(instruction)) { use("AUDIO"); use("REPEAT_INSTRUCTION"); } }} style={s.sound}>
            <Text style={{ fontSize: 26 }}>🔊</Text>
          </Pressable>
        )}
        <Text accessibilityRole="header" style={[s.prompt, { fontSize: big }]}>{steps.length > 1 ? activity.title : first.instruction}</Text>
      </View>
      {preferences.responseMethod === "CAREGIVER_ASSISTED" && <Body muted>Anak menunjuk jawaban, pendamping yang menekan.</Body>}

      {objects.length > 0 ? (
        <CountBoard key={`count-${round}`} tokens={objects} onCount={preferences.audioEnabled ? (count) => say(String(count)) : undefined} />
      ) : (
        showVisual && <Text style={s.visual} accessibilityLabel="Gambar petunjuk">{first.visual}</Text>
      )}

      <View key={round}>
        {response.kind === "choice" && <ChoiceResponse options={response.options ?? []} disabled={disabled} onAnswer={(value) => send({ type: "choice", value })} onHear={preferences.audioEnabled ? say : undefined} />}
        {response.kind === "order" && <OrderResponse options={response.options ?? []} disabled={disabled} onAnswer={(values) => send({ type: "order", values })} />}
        {response.kind === "trace" && <TraceResponse letter={response.target ?? ""} disabled={disabled} onDone={() => send({ type: "completed" })} />}
        {response.kind === "done" && <DoneResponse steps={steps} disabled={disabled} onDone={() => send({ type: "completed" })} />}
        {response.kind === "paper" && (
          <View style={{ gap: space.md }}>
            {response.target && <Text style={[s.prompt, { fontSize: 44, textAlign: "center" }]}>{response.target}</Text>}
            {steps.length > 1 && <StepStrip steps={steps} active={0} />}
            <View style={s.handoff}>
              <Title>Untuk pendamping</Title>
              <Body>Lihat tulisan di kertas. Aplikasi tidak menilai tulisan tangan.</Body>
              <Button label="Sudah menulis" disabled={disabled} onPress={() => send({ type: "caregiver_confirmed", confirmed: true })} />
              <Button label="Belum" variant="quiet" disabled={disabled} onPress={() => send({ type: "caregiver_confirmed", confirmed: false })} />
            </View>
          </View>
        )}
      </View>

      {error ? (
        <View style={{ gap: space.sm }}>
          <ErrorNotice error={error} />
          {pending.current && <Button label="Kirim ulang jawaban" busy={sending} onPress={() => send()} />}
        </View>
      ) : null}

      {panel === "hint" && <Notice>Petunjuk: {activity.hint}</Notice>}
      {panel === "example" && <Notice>Contoh: {activity.example}</Notice>}
      {panel === "material" && step.material && <Notice>{step.material.title}{materialBody ? `\n\n${materialBody}` : ""}</Notice>}
      {step.adaptationReason && <Body muted>{REASON_LABELS[step.adaptationReason]}</Body>}

      <View style={s.helpers} accessibilityLabel="Bantuan">
        {activity.hint && <Button label="Petunjuk" variant="quiet" onPress={() => { setPanel(panel === "hint" ? null : "hint"); use("HINT"); }} />}
        {activity.example && <Button label="Contoh" variant="quiet" onPress={() => { setPanel(panel === "example" ? null : "example"); use("WORKED_EXAMPLE"); }} />}
        {step.material && <Button label="Materi" variant="quiet" onPress={() => setPanel(panel === "material" ? null : "material")} />}
        <Button label="Lewati" variant="quiet" disabled={busy} onPress={onSkip} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  top: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  exit: { minHeight: 48, minWidth: 72, paddingHorizontal: space.md, borderRadius: radius, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.nila200, alignItems: "center", justifyContent: "center" },
  exitText: { fontSize: 16, fontWeight: "600", color: colors.nila700 },
  main: { padding: space.lg, gap: space.md, paddingBottom: 64 },
  center: { gap: space.md, alignItems: "stretch", paddingTop: space.lg },
  backdrop: { flex: 1, backgroundColor: "rgba(23,27,61,0.5)", justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.paper, padding: space.lg, gap: space.md, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  skill: { fontSize: 16, fontWeight: "700", color: colors.nila700, textTransform: "uppercase", letterSpacing: 1 },
  sound: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.nila100, alignItems: "center", justifyContent: "center" },
  prompt: { flex: 1, fontWeight: "700", color: colors.ink },
  visual: { fontSize: 48, textAlign: "center" },
  handoff: { gap: space.sm, padding: space.md, borderRadius: radius, backgroundColor: colors.clay100 },
  helpers: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  clock: { fontSize: 56, fontWeight: "700", color: colors.nila700, textAlign: "center" },
});
