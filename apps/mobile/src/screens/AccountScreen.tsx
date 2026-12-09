import { useState } from "react";
import { Linking } from "react-native";
import { Body, Button, Card, Screen, Title } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { WEB_APP_URL } from "../services/ApiService";

export function AccountScreen() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <Title>Akun</Title>
      <Card>
        <Body>{user?.displayName}</Body>
        <Body muted>{user?.email}</Body>
      </Card>
      <Body muted>Pengaturan lanjutan, seperti rutinitas, catatan pendamping, dan berbagi akses, tersedia di aplikasi web dengan akun yang sama.</Body>
      <Button label="Buka aplikasi web" variant="quiet" onPress={() => void Linking.openURL(WEB_APP_URL)} />
      <Button label="Keluar" busy={busy} onPress={async () => { setBusy(true); await logout(); }} />
    </Screen>
  );
}
