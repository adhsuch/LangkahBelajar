// Answer controls for one practice step, ported from apps/web/src/pages/practice.tsx.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "../components/ui";
import { colors, radius, space, touch } from "../theme";

/** Splits text into visible characters, keeping emoji modifiers and joiners with their emoji. */
export function graphemes(text: string): string[] {
  const parts: string[] = [];
  let join = false;
  for (const char of Array.from(text)) {
    const code = char.codePointAt(0)!;
    const attaches = code === 0xfe0f || code === 0x200d || (code >= 0x1f3fb && code <= 0x1f3ff) || join;
    if (attaches && parts.length > 0) parts[parts.length - 1] += char;
    else parts.push(char);
    join = code === 0x200d;
  }
  return parts.filter((part) => part.trim());
}

const isTextual = (value: string) => /[A-Za-z0-9À-ɏ]/.test(value);

function optionLabel(option: string) {
  if (isTextual(option)) return option;
  const parts = graphemes(option);
  return parts.length > 1 ? `${parts.length} gambar ${parts[0]}` : option;
}

/** Counting pictures are the question itself; a visual with letters or digits is not something to count. */
export const countableObjects = (visual?: string) => {
  if (!visual) return [];
  const parts = graphemes(visual);
  return parts.some((part) => part !== "+" && isTextual(part)) ? [] : parts;
};

export function ChoiceResponse({ options, disabled, onAnswer, onHear }: { options: string[]; disabled: boolean; onAnswer: (value: string) => void; onHear?: (value: string) => void }) {
  return (
    <View style={s.choices}>
      {options.map((option) => (
        <View key={option} style={s.choiceWrap}>
          <Pressable accessibilityRole="button" accessibilityLabel={optionLabel(option)} disabled={disabled} onPress={() => onAnswer(option)} style={({ pressed }) => [s.choice, disabled && s.off, pressed && s.pressed]}>
            <Text style={[s.choiceText, option.length > 3 && { fontSize: 22 }]}>{option}</Text>
          </Pressable>
          {onHear && isTextual(option) && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Dengar ${option}`} onPress={() => onHear(option)} style={s.hear}>
              <Text style={s.hearText}>🔊</Text>
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
}

/** The child touches each object and sees the running count, so counting is done rather than guessed. */
export function CountBoard({ tokens, onCount }: { tokens: string[]; onCount?: (count: number) => void }) {
  const [order, setOrder] = useState<number[]>([]);
  function toggle(index: number) {
    const next = order.includes(index) ? order.filter((item) => item !== index) : [...order, index];
    setOrder(next);
    if (next.length > order.length) onCount?.(next.length);
  }
  return (
    <View style={{ gap: space.sm, alignItems: "center" }}>
      <View style={s.countRow}>
        {tokens.map((token, index) =>
          token === "+" ? (
            <Text key={index} style={s.plus} accessibilityLabel="tambah">+</Text>
          ) : (
            <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Benda ${index + 1}`} accessibilityState={{ selected: order.includes(index) }} onPress={() => toggle(index)} style={[s.object, order.includes(index) && s.objectOn]}>
              <Text style={{ fontSize: 34 }}>{token}</Text>
              {order.includes(index) && <Text style={s.badge}>{order.indexOf(index) + 1}</Text>}
            </Pressable>
          ),
        )}
      </View>
      <Text style={s.hint} accessibilityLiveRegion="polite">{order.length > 0 ? `Sudah dihitung: ${order.length}` : "Sentuh satu per satu"}</Text>
    </View>
  );
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export function OrderResponse({ options, disabled, onAnswer }: { options: string[]; disabled: boolean; onAnswer: (values: string[]) => void }) {
  const [placed, setPlaced] = useState<string[]>([]);
  const tray = options.filter((option) => !placed.includes(option));
  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.sm }} accessibilityLabel="Urutanmu">
        {placed.map((item, index) => (
          <View key={item} style={s.orderRow}>
            <Text style={s.orderNumber}>{index + 1}</Text>
            <Text style={[s.choiceText, { flex: 1, fontSize: 20, textAlign: "left" }]}>{item}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Naikkan ${item}`} disabled={disabled || index === 0} onPress={() => setPlaced(move(placed, index, index - 1))} style={[s.arrow, index === 0 && s.off]}><Text style={s.arrowText}>▲</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Turunkan ${item}`} disabled={disabled || index === placed.length - 1} onPress={() => setPlaced(move(placed, index, index + 1))} style={[s.arrow, index === placed.length - 1 && s.off]}><Text style={s.arrowText}>▼</Text></Pressable>
          </View>
        ))}
      </View>
      {tray.length > 0 && (
        <View style={s.choices}>
          {tray.map((option) => (
            <Pressable key={option} accessibilityRole="button" accessibilityLabel={option} disabled={disabled} onPress={() => setPlaced([...placed, option])} style={({ pressed }) => [s.choice, { minWidth: 140 }, pressed && s.pressed]}>
              <Text style={[s.choiceText, { fontSize: 20 }]}>{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button label="Kirim urutan" disabled={disabled || tray.length > 0} onPress={() => onAnswer(placed)} />
      <Button label="Ulang" variant="quiet" disabled={disabled || placed.length === 0} onPress={() => setPlaced([])} />
    </View>
  );
}

// shortcut: shows the letter to trace with a finger but records no strokes; tracing is scored as completion
// on the server either way. Add a drawing surface (react-native-svg + gestures) if stroke feedback is needed.
export function TraceResponse({ letter, disabled, onDone }: { letter: string; disabled: boolean; onDone: () => void }) {
  return (
    <View style={{ gap: space.md, alignItems: "stretch" }}>
      <View style={s.trace} accessible accessibilityLabel={`Huruf ${letter} untuk ditelusuri`}>
        <Text style={s.traceLetter}>{letter}</Text>
      </View>
      <Text style={s.hint}>Telusuri huruf dengan jari, mulai dari atas.</Text>
      <Button label="Selesai" disabled={disabled} onPress={onDone} />
    </View>
  );
}

export function StepStrip({ steps, active }: { steps: string[]; active: number }) {
  return (
    <View style={{ gap: space.sm }}>
      {steps.map((step, index) => (
        <View key={step} style={[s.stepRow, index === active && s.stepActive]} accessibilityState={{ selected: index === active }}>
          <Text style={s.stepNumber}>{index < active ? "✓" : index + 1}</Text>
          <Text style={[s.hint, { flex: 1, textAlign: "left", color: index < active ? colors.inkSoft : colors.ink }]}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

/** Multi-step tasks highlight one instruction at a time and confirm each before moving on. */
export function DoneResponse({ steps, disabled, onDone }: { steps: string[]; disabled: boolean; onDone: () => void }) {
  const [active, setActive] = useState(0);
  const last = active >= steps.length - 1;
  return (
    <View style={{ gap: space.md }}>
      {steps.length > 1 && <StepStrip steps={steps} active={active} />}
      <Button label={last ? "Selesai" : "Sudah"} disabled={disabled} onPress={() => (last ? onDone() : setActive(active + 1))} />
    </View>
  );
}

const s = StyleSheet.create({
  choices: { flexDirection: "row", flexWrap: "wrap", gap: space.md, justifyContent: "center" },
  choiceWrap: { alignItems: "center", gap: space.xs },
  choice: { minWidth: 96, minHeight: 88, paddingHorizontal: space.md, borderRadius: radius + 4, backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.nila700, alignItems: "center", justifyContent: "center" },
  choiceText: { fontSize: 34, fontWeight: "700", color: colors.ink, textAlign: "center" },
  hear: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  hearText: { fontSize: 22 },
  off: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.96 }], backgroundColor: colors.nila100 },
  countRow: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, justifyContent: "center", alignItems: "center" },
  object: { width: 68, height: 68, borderRadius: radius, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.slate200, alignItems: "center", justifyContent: "center" },
  objectOn: { borderColor: colors.nila500, backgroundColor: colors.nila100 },
  badge: { position: "absolute", top: -8, right: -8, minWidth: 26, height: 26, borderRadius: 13, backgroundColor: colors.coral400, color: colors.ink, textAlign: "center", fontWeight: "700", fontSize: 15, lineHeight: 26, overflow: "hidden" },
  plus: { fontSize: 34, fontWeight: "700", color: colors.ink },
  hint: { fontSize: 18, color: colors.ink, textAlign: "center" },
  orderRow: { flexDirection: "row", alignItems: "center", gap: space.sm, backgroundColor: colors.surface, borderRadius: radius, borderWidth: 2, borderColor: colors.nila200, padding: space.sm },
  orderNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.nila700, color: "white", textAlign: "center", lineHeight: 32, fontWeight: "700", overflow: "hidden" },
  arrow: { width: touch, height: touch, borderRadius: radius, backgroundColor: colors.nila100, alignItems: "center", justifyContent: "center" },
  arrowText: { fontSize: 20, color: colors.nila700 },
  trace: { height: 240, borderRadius: radius + 4, backgroundColor: colors.surface, borderWidth: 3, borderStyle: "dashed", borderColor: colors.nila500, alignItems: "center", justifyContent: "center" },
  traceLetter: { fontSize: 180, fontWeight: "700", color: colors.nila200 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: space.sm, padding: space.sm, borderRadius: radius, backgroundColor: colors.surface },
  stepActive: { borderWidth: 2, borderColor: colors.nila500, backgroundColor: colors.nila100 },
  stepNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.nila700, color: "white", textAlign: "center", lineHeight: 30, fontWeight: "700", overflow: "hidden" },
});
