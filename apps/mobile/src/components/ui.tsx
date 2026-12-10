import { useState, type ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ImageStyle, type TextInputProps } from "react-native";
import { errorMessage } from "../copy";
import { materialImage } from "../materialText";
import { colors, radius, space, touch } from "../theme";

export function Screen({ children }: { children: ReactNode }) {
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.title}>{children}</Text>;
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && styles.muted]}>{children}</Text>;
}

type ButtonVariant = "primary" | "accent" | "quiet";
export function Button({ label, onPress, variant = "primary", disabled, busy }: { label: string; onPress: () => void; variant?: ButtonVariant; disabled?: boolean; busy?: boolean }) {
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], off && styles.disabled, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={variant === "quiet" ? colors.nila700 : "white"} /> : <Text style={[styles.buttonText, variant === "quiet" && styles.quietText, variant === "accent" && styles.accentText]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, ...input }: { label: string; error?: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkSoft}
        style={[styles.input, error ? styles.inputError : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "good" | "error"; children: ReactNode }) {
  return (
    <View accessibilityRole={tone === "error" || tone === "warn" ? "alert" : undefined} style={[styles.notice, styles[`notice_${tone}`]]}>
      <Text style={[styles.body, tone === "error" && { color: colors.danger }]}>{children}</Text>
    </View>
  );
}

/** Shows the Indonesian message for an API error, with an optional retry. */
export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <View style={{ gap: space.sm }}>
      <Notice tone="error">{errorMessage(error)}</Notice>
      {onRetry && <Button label="Coba lagi" variant="quiet" onPress={onRetry} />}
    </View>
  );
}

export function Loading({ label = "Memuat…" }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.nila700} />
      <Text style={styles.body}>{label}</Text>
    </View>
  );
}

export function Empty({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <View style={[styles.card, styles.center]}>
      <Text style={[styles.body, { textAlign: "center" }]}>{text}</Text>
      {action}
    </View>
  );
}

export function Card({ children, onPress, label }: { children: ReactNode; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={styles.card}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

/** A partner picture that shows a short message instead of an empty box when it cannot load. */
export function PartnerImage({ uri, label, style }: { uri: string; label?: string; style: ImageStyle }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <View style={[style, styles.imageMissing]}>
        <Text style={[styles.body, styles.muted]}>Gambar belum bisa dimuat.</Text>
      </View>
    );
  }
  return <Image source={materialImage(uri)} style={[style, { backgroundColor: colors.nila100 }]} accessibilityLabel={label} accessibilityIgnoresInvertColors onError={() => setFailed(true)} />;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={label} onPress={onPress} style={[styles.chip, selected && styles.chipOn]}>
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xl * 2 },
  title: { fontSize: 26, fontWeight: "700", color: colors.ink },
  body: { fontSize: 17, lineHeight: 25, color: colors.ink },
  muted: { color: colors.inkSoft },
  button: { minHeight: touch, borderRadius: radius, paddingHorizontal: space.lg, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: colors.nila700 },
  accent: { backgroundColor: colors.coral400, borderWidth: 2, borderColor: colors.ink },
  quiet: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.nila200 },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  buttonText: { color: "white", fontSize: 18, fontWeight: "600" },
  quietText: { color: colors.nila700 },
  accentText: { color: colors.ink },
  field: { gap: space.xs },
  label: { fontSize: 16, fontWeight: "600", color: colors.ink },
  input: { minHeight: touch, borderRadius: radius, borderWidth: 2, borderColor: colors.slate200, backgroundColor: colors.surface, paddingHorizontal: space.md, fontSize: 17, color: colors.ink },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 15 },
  notice: { borderRadius: radius, padding: space.md },
  notice_info: { backgroundColor: colors.nila100 },
  notice_warn: { backgroundColor: colors.clay100 },
  notice_good: { backgroundColor: colors.daun200 },
  notice_error: { backgroundColor: colors.dangerBg },
  center: { alignItems: "center", justifyContent: "center", gap: space.md, padding: space.lg },
  imageMissing: { backgroundColor: colors.nila100, alignItems: "center", justifyContent: "center", padding: space.md },
  card: { backgroundColor: colors.surface, borderRadius: radius, padding: space.md, gap: space.sm, borderWidth: 1, borderColor: colors.slate200 },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: space.md, justifyContent: "center", borderWidth: 2, borderColor: colors.nila200, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.nila700, borderColor: colors.nila700 },
  chipText: { fontSize: 16, color: colors.nila700, fontWeight: "600" },
  chipTextOn: { color: "white" },
});
