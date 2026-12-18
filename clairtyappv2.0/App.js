import 'react-native-gesture-handler'
import { Feather } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { registerRootComponent } from 'expo'
import * as Haptics from 'expo-haptics'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import ErrorBoundary from './src/components/ErrorBoundary'
import { useClarityData } from './src/hooks/useClarityData'
import { useFitnessData } from './src/hooks/useFitnessData'
import { useProfile } from './src/hooks/useProfile'
import { ThemeContext, useThemeProvider } from './src/hooks/useTheme'
import { useWallpaper } from './src/hooks/useWallpaper'

import AnalyticsDetailScreen from './src/screens/AnalyticsDetailScreen'
import AwardsListScreen from './src/screens/AwardsListScreen'
import CoachScreen from './src/screens/CoachScreen'
import FitnessScreen from './src/screens/FitnessScreen'
import HomeScreen from './src/screens/HomeScreen'
import PremiumScreen from './src/screens/PremiumScreen'
import SettingsScreen from './src/screens/SettingsScreen'
import StatsScreen from './src/screens/StatsScreen'

// CLAIRTYAPP_V2 — pre-Asuka Clarity, Expo SDK 58 / Expo Go safe
console.log('[CLAIRTYAPP_V2] App.js module evaluated — expect solid Home, not WaifuStage')
const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()
const RAILWAY_API = 'https://clarity-app-production-e136.up.railway.app'

const TABS = [
  { name: 'Home', icon: 'home' },
  { name: 'Coach', icon: 'message-circle' },
  { name: 'Stats', icon: 'bar-chart-2' },
  { name: 'Premium', icon: 'star' },
]

/**
 * Inline opaque gate — NOT LoginScreen.js, NOT wallpaper, NOT gear.
 * If Metro logs "InlineLoginGate" but phone still shows wallpaper+gear, Expo Go is not this bundle.
 */
function InlineLoginGate({ onDone }) {
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    console.log('[CLAIRTYAPP_V2] InlineLoginGate mounted (opaque, no wallpaper)')
    const t = setTimeout(() => {
      console.log('[CLAIRTYAPP_V2] auto guest escape after 2s')
      finishGuest()
    }, 2000)
    return () => clearTimeout(t)
  }, [])

  const finishGuest = async () => {
    if (busy) return
    setBusy(true)
    try {
      await AsyncStorage.setItem('onboarding-done', 'yes')
      await AsyncStorage.setItem('login-type', 'guest')
      await AsyncStorage.setItem('user-name', 'Guest')
      console.log('[CLAIRTYAPP_V2] guest login written — entering tabs')
      onDone('Guest')
    } catch (e) {
      console.warn('[CLAIRTYAPP_V2] guest login failed', e?.message)
      setBusy(false)
    }
  }

  return (
    <View style={gateStyles.root} pointerEvents='box-none'>
      <View style={gateStyles.strip}>
        <Text style={gateStyles.stripText}>CLAIRTYAPP_V2_UI · phase=login INLINE</Text>
      </View>
      <View style={gateStyles.body}>
        <Text style={gateStyles.title}>CLARITY</Text>
        <Text style={gateStyles.sub}>Opaque login gate — no wallpaper / no gear</Text>
        <TouchableOpacity
          style={gateStyles.btn}
          activeOpacity={0.85}
          disabled={busy}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
            finishGuest()
          }}
        >
          <Text style={gateStyles.btnText}>{busy ? 'Entering…' : 'Continue as guest'}</Text>
        </TouchableOpacity>
        <Text style={gateStyles.hint}>Auto-continues as guest in 2s</Text>
      </View>
    </View>
  )
}

const gateStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#12121a' },
  strip: { backgroundColor: '#dc2626', paddingTop: 54, paddingBottom: 10, paddingHorizontal: 12 },
  stripText: { color: '#fff', fontWeight: '800', fontSize: 12, textAlign: 'center' },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 16 },
  title: { color: '#fff', fontSize: 36, fontWeight: '800', letterSpacing: 6, textAlign: 'center' },
  sub: { color: '#c4b5fd', fontSize: 14, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  btn: {
    height: 58,
    borderRadius: 16,
    backgroundColor: '#a78bfa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#0a0a12', fontSize: 18, fontWeight: '800' },
  hint: { color: 'rgba(255,255,255,0.45)', fontSize: 12, textAlign: 'center' },
})

function TabItem({ route, focused, onPress }) {
  const scale = useSharedValue(1)
  const tab = TABS.find(t => t.name === route.name)
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  return (
    <TouchableOpacity
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        scale.value = withSpring(0.85, { damping: 8 }, () => { scale.value = withSpring(1, { damping: 8 }) })
        onPress()
      }}
      onPressIn={() => { scale.value = withSpring(1.15, { damping: 6, stiffness: 300 }) }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 10, stiffness: 200 }) }}
      style={styles.ftab}
      activeOpacity={1}
    >
      {focused && <View style={styles.activeBlob} />}
      <Animated.View style={animStyle}>
        <Feather name={tab?.icon || 'circle'} size={20} color={focused ? '#fff' : 'rgba(255,255,255,0.55)'} />
      </Animated.View>
      <Animated.Text style={[styles.ftabLabel, animStyle, { color: focused ? '#fff' : 'rgba(255,255,255,0.55)', fontWeight: focused ? '600' : '400' }]}>
        {route.name}
      </Animated.Text>
    </TouchableOpacity>
  )
}

function SolidTabBar({ state, navigation }) {
  return (
    <View style={styles.tabContainer} pointerEvents="box-none">
      <View style={[styles.tabWrap, styles.tabWrapSolid]}>
        <View style={styles.tabInner}>
          {state.routes.map((route, index) => (
            <TabItem
              key={route.name}
              route={route}
              focused={state.index === index}
              onPress={() => navigation.navigate(route.name)}
            />
          ))}
        </View>
      </View>
    </View>
  )
}

function TabNavigator({ data, profile, wallpaper }) {
  return (
    <Tab.Navigator
      tabBar={(props) => <SolidTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#12121a', flex: 1 } }}
    >
      <Tab.Screen name='Home'>
        {({ navigation }) => (
          <ErrorBoundary>
            <HomeScreen data={data} profile={profile} wallpaper={wallpaper} onSettingsPress={() => navigation.navigate('Settings')} />
          </ErrorBoundary>
        )}
      </Tab.Screen>
      <Tab.Screen name='Coach'>{() => <ErrorBoundary><CoachScreen data={data} /></ErrorBoundary>}</Tab.Screen>
      <Tab.Screen name='Stats'>{({ navigation }) => <ErrorBoundary><StatsScreen data={data} navigation={navigation} /></ErrorBoundary>}</Tab.Screen>
      <Tab.Screen name='Premium'>{() => <ErrorBoundary><PremiumScreen /></ErrorBoundary>}</Tab.Screen>
    </Tab.Navigator>
  )
}

function App() {
  const data = useClarityData()
  const theme = useThemeProvider()
  const profile = useProfile()
  const wallpaper = useWallpaper()
  // Skip onboarding carousel — go straight to login gate / tabs
  const [showLogin, setShowLogin] = useState(true)
  const [bootReady, setBootReady] = useState(false)

  const { steps } = useFitnessData(data.toggleHabit, data.todayHabits)

  useEffect(() => {
    const syncToRailway = async () => {
      const userId = await AsyncStorage.getItem('user-id')
      const token = await AsyncStorage.getItem('auth-token')
      if (!userId || !token || !data.loaded) return
      try {
        await fetch(`${RAILWAY_API}/api/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({
            userId,
            name: profile?.name || 'User',
            history: data.history,
            seenMilestones: data.seenMilestones,
            steps,
            sleepHours: 0,
            pushToken: null,
          }),
        })
      } catch (e) {
        console.error('Sync error:', e.message)
      }
    }
    if (data.loaded) syncToRailway()
  }, [steps, data.todayHabits, data.loaded])

  useEffect(() => {
    let cancelled = false
    const bootTimer = setTimeout(() => {
      if (!cancelled) {
        console.warn('[CLAIRTYAPP_V2] bootReady forced after timeout')
        setBootReady(true)
      }
    }, 4000)
    ;(async () => {
      try {
        // Always mark onboarding done so we never sit on a blank carousel
        await AsyncStorage.setItem('onboarding-done', 'yes')
        const loginType = await AsyncStorage.getItem('login-type')
        if (cancelled) return
        if (loginType === 'apple' || loginType === 'google' || loginType === 'guest') {
          setShowLogin(false)
        }
      } catch (e) {
        console.warn('[CLAIRTYAPP_V2] boot storage read failed', e?.message)
      } finally {
        if (!cancelled) setBootReady(true)
      }
    })()
    return () => {
      cancelled = true
      clearTimeout(bootTimer)
    }
  }, [])

  // LOADING — opaque only, no wallpaper
  if (!data.loaded || !bootReady) {
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#12121a' }}>
        <View style={{ flex: 1, backgroundColor: '#12121a', alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
          <View style={{ backgroundColor: '#dc2626', position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 54, paddingBottom: 10 }}>
            <Text style={{ color: '#fff', fontWeight: '800', textAlign: 'center', fontSize: 12 }}>CLAIRTYAPP_V2_UI · phase=loading</Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.7)' }}>CLAIRTYAPP_V2 loading…</Text>
        </View>
      </GestureHandlerRootView>
    )
  }

  // LOGIN — ONLY InlineLoginGate. No Image, no gear, no LoginScreen.js, no shell wallpaper.
  if (showLogin) {
    console.log('[CLAIRTYAPP_V2] phase=login — rendering InlineLoginGate only')
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#12121a' }}>
        <SafeAreaProvider>
          <StatusBar style='light' />
          <ErrorBoundary>
            <InlineLoginGate
              onDone={(name) => {
                AsyncStorage.setItem('user-name', name)
                profile.reloadProfile()
                setShowLogin(false)
              }}
            />
          </ErrorBoundary>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    )
  }

  // TABS — solid scenes; no full-bleed wallpaper (prevents blank cover)
  console.log('[CLAIRTYAPP_V2] rendering tabs shell (no wallpaper layer)')
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#12121a' }}>
      <ThemeContext.Provider value={theme}>
        <SafeAreaProvider>
          <StatusBar style='light' />
          <ErrorBoundary>
            <View style={{ flex: 1, backgroundColor: '#12121a' }}>
              <View style={{ backgroundColor: '#dc2626', paddingTop: 54, paddingBottom: 8, zIndex: 9999 }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12, textAlign: 'center' }}>
                  CLAIRTYAPP_V2_UI · phase=tabs
                </Text>
              </View>
              <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#12121a', flex: 1 } }}>
                  <Stack.Screen name='Tabs'>
                    {() => <TabNavigator data={data} profile={profile} wallpaper={wallpaper} />}
                  </Stack.Screen>
                  <Stack.Screen name='AnalyticsDetail' options={{ gestureEnabled: true, animation: 'slide_from_bottom' }}>
                    {(props) => <AnalyticsDetailScreen {...props} data={data} wallpaper={wallpaper} />}
                  </Stack.Screen>
                  <Stack.Screen name='AwardsList' options={{ gestureEnabled: true, animation: 'slide_from_right' }}>
                    {(props) => <AwardsListScreen {...props} />}
                  </Stack.Screen>
                  <Stack.Screen name='Settings' options={{ gestureEnabled: true, animation: 'slide_from_right', contentStyle: { backgroundColor: '#09090b' } }}>
                    {() => <SettingsScreen profile={profile} wallpaper={wallpaper} onLogout={() => setShowLogin(true)} />}
                  </Stack.Screen>
                  <Stack.Screen name='Fitness' options={{ gestureEnabled: true, animation: 'slide_from_right' }}>
                    {() => <FitnessScreen data={data} />}
                  </Stack.Screen>
                </Stack.Navigator>
              </NavigationContainer>
            </View>
          </ErrorBoundary>
        </SafeAreaProvider>
      </ThemeContext.Provider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  tabContainer: { position: 'absolute', bottom: 24, left: 16, right: 16, zIndex: 100, elevation: 100 },
  tabWrap: { width: '100%', borderRadius: 28, overflow: 'hidden' },
  tabWrapSolid: {
    backgroundColor: 'rgba(18,18,28,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    minHeight: 58,
  },
  tabInner: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 4 },
  ftab: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 40, gap: 2, position: 'relative' },
  activeBlob: {
    position: 'absolute',
    top: 0,
    left: 4,
    right: 4,
    bottom: 0,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  ftabLabel: { fontSize: 10, letterSpacing: 0.2, zIndex: 1 },
})

registerRootComponent(App)
