import { useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { useEffect } from "react";

const APP_URL = "https://nex.stei.site/api/app/";
const TRUSTED_ORIGIN = new URL(APP_URL).origin;

export default function App() {
  const web = useRef<WebView<Record<never, never>>>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack) { web.current?.goBack(); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [canGoBack]);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {failed ? (
          <View style={styles.message}>
            <Text style={styles.title}>Koneksi belum tersedia</Text>
            <Text style={styles.body}>Periksa internet, lalu coba lagi. Data akun dan latihan tetap tersimpan di server.</Text>
            <Pressable accessibilityRole="button" style={styles.button} onPress={() => { setFailed(false); setLoading(true); }}><Text style={styles.buttonText}>Coba lagi</Text></Pressable>
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(APP_URL)}><Text style={styles.link}>Buka melalui browser</Text></Pressable>
          </View>
        ) : (
          <WebView<Record<never, never>> ref={web} source={{ uri: APP_URL }} style={styles.web}
            originWhitelist={[TRUSTED_ORIGIN]} sharedCookiesEnabled thirdPartyCookiesEnabled={false}
            javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
            onLoadStart={() => setLoading(true)} onLoadEnd={() => setLoading(false)}
            onError={() => { setFailed(true); setLoading(false); }}
            onHttpError={(event) => { if (event.nativeEvent.statusCode >= 500) { setFailed(true); setLoading(false); } }}
            onNavigationStateChange={(state) => setCanGoBack(state.canGoBack)}
            onShouldStartLoadWithRequest={(request) => {
              if (request.url === "about:blank") return true;
              try {
                const url = new URL(request.url);
                if (url.origin === TRUSTED_ORIGIN && url.pathname.startsWith("/api/app")) return true;
                if (url.protocol === "https:") void Linking.openURL(request.url);
              } catch { /* Ignore unsupported links. */ }
              return false;
            }}
          />
        )}
        {loading && !failed && <View style={styles.loading}><ActivityIndicator size="large" color="#343458" /><Text style={styles.body}>Membuka LangkahBelajar…</Text></View>}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f6f6fb" }, web: { flex: 1, backgroundColor: "#f6f6fb" },
  loading: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#f6f6fb" },
  message: { flex: 1, padding: 28, justifyContent: "center", gap: 20 }, title: { fontSize: 26, fontWeight: "700", color: "#202033" },
  body: { fontSize: 17, lineHeight: 26, color: "#343458" }, button: { backgroundColor: "#343458", padding: 17, borderRadius: 14, alignItems: "center" },
  buttonText: { color: "white", fontSize: 18, fontWeight: "600" }, link: { fontSize: 17, color: "#343458", textDecorationLine: "underline", textAlign: "center" }
});
