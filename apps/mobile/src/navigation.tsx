import Ionicons from "@expo/vector-icons/Ionicons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer, DefaultTheme, type NavigatorScreenParams } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import { Loading } from "./components/ui";
import { useAuth } from "./context/AuthContext";
import { AccountScreen } from "./screens/AccountScreen";
import { AddChildScreen } from "./screens/AddChildScreen";
import { CaregiversScreen } from "./screens/CaregiversScreen";
import { ChildrenScreen } from "./screens/ChildrenScreen";
import { CultureScreen } from "./screens/CultureScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { MaterialDetailScreen } from "./screens/MaterialDetailScreen";
import { ProgressScreen } from "./screens/ProgressScreen";
import { RegisterScreen } from "./screens/RegisterScreen";
import { SessionScreen } from "./screens/SessionScreen";
import { colors } from "./theme";
import type { Material } from "./types";

export type AuthStackParams = { Login: undefined; Register: undefined };
export type TabParams = { Children: undefined; Culture: undefined; Progress: { childId?: string } | undefined; Account: undefined };
export type MainStackParams = {
  Tabs: NavigatorScreenParams<TabParams>;
  AddChild: undefined;
  Caregivers: { childId: string; nickname: string; isOwner: boolean };
  MaterialDetail: { material: Material };
  Session: { sessionId: string; nickname: string };
};

export type AuthScreenProps<K extends keyof AuthStackParams> = NativeStackScreenProps<AuthStackParams, K>;
export type MainScreenProps<K extends keyof MainStackParams> = NativeStackScreenProps<MainStackParams, K>;
export type TabScreenProps<K extends keyof TabParams> = CompositeScreenProps<BottomTabScreenProps<TabParams, K>, NativeStackScreenProps<MainStackParams>>;

const AuthStack = createNativeStackNavigator<AuthStackParams>();
const MainStack = createNativeStackNavigator<MainStackParams>();
const Tab = createBottomTabNavigator<TabParams>();

const TAB_ICONS: Record<keyof TabParams, keyof typeof Ionicons.glyphMap> = {
  Children: "people",
  Culture: "map",
  Progress: "stats-chart",
  Account: "person-circle",
};

const header = { headerStyle: { backgroundColor: colors.paper }, headerTintColor: colors.nila900, headerTitleStyle: { fontWeight: "700" as const } };

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...header,
        tabBarActiveTintColor: colors.nila700,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarLabelStyle: { fontSize: 13, fontWeight: "600" },
        tabBarStyle: { minHeight: 64, paddingTop: 6 },
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} color={color} size={size} />,
      })}
    >
      <Tab.Screen name="Children" component={ChildrenScreen} options={{ title: "Anak" }} />
      <Tab.Screen name="Culture" component={CultureScreen} options={{ title: "Kenal Budaya" }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: "Progres" }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: "Akun" }} />
    </Tab.Navigator>
  );
}

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.paper, primary: colors.nila700 } };

export function RootNavigator() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading label="Membuka LangkahBelajar…" />;
  return (
    <NavigationContainer theme={theme}>
      {user ? (
        <MainStack.Navigator screenOptions={header}>
          <MainStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <MainStack.Screen name="AddChild" component={AddChildScreen} options={{ title: "Tambah anak" }} />
          <MainStack.Screen name="Caregivers" component={CaregiversScreen} options={{ title: "Pendamping" }} />
          <MainStack.Screen name="MaterialDetail" component={MaterialDetailScreen} options={{ title: "Materi" }} />
          {/* Ruang Anak: no header and no swipe-back, leaving takes the caregiver exit gate. */}
          <MainStack.Screen name="Session" component={SessionScreen} options={{ headerShown: false, gestureEnabled: false }} />
        </MainStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={header}>
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: "Masuk" }} />
          <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: "Daftar" }} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
