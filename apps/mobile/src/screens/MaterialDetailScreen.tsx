import { useState } from "react";
import { Image, Linking, Text } from "react-native";
import { Body, Button, Notice, Screen, Title, styles } from "../components/ui";
import { SKILL_LABELS, partnerOf } from "../copy";
import type { MainScreenProps } from "../navigation";
import { speak } from "../speech";
import { colors } from "../theme";
import { materialImage, materialText } from "../materialText";

export function MaterialDetailScreen({ route }: MainScreenProps<"MaterialDetail">) {
  const { material } = route.params;
  const text = materialText(material.mediaUrl);
  const partner = partnerOf(material.materialId);
  const [noVoice, setNoVoice] = useState(false);
  return (
    <Screen>
      <Title>{material.title}</Title>
      <Body muted>{SKILL_LABELS[material.skillCode]}, tahap {material.level}</Body>
      {material.format === "VISUAL" && (
        <Image source={materialImage(material.mediaUrl)} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: colors.nila100 }} accessibilityLabel={material.title} />
      )}
      {text && <Text style={[styles.body, { fontSize: 19, lineHeight: 29 }]}>{text}</Text>}
      {text && <Button label="Dengarkan" variant="quiet" onPress={() => setNoVoice(!speak(text))} />}
      {noVoice && <Notice tone="warn">Suara bawaan belum tersedia untuk teks ini. Pendamping dapat membacakannya.</Notice>}
      {!text && material.format !== "VISUAL" && <Button label="Buka materi" variant="quiet" onPress={() => void Linking.openURL(material.mediaUrl)} />}
      {partner && (
        <Notice>
          Data dari {partner}{partner === "NusaJejak" ? ", dengan ringkasan dari Wikipedia Indonesia bila tersedia" : ""}. Dipakai untuk latihan membaca, berhitung, dan mengikuti instruksi.
        </Notice>
      )}
    </Screen>
  );
}
