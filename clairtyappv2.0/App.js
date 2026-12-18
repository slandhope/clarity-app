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
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import DebugStrip from './src/components/DebugStrip'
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
import LoginScreen from './src/screens/LoginScreen'
import OnboardingScreen from './src/screens/OnboardingScreen'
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
  // Solid bar only — expo-glass-effect can render empty in Expo Go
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
  const [showOnboarding, setShowOnboarding] = useState(true)
  const [showLogin, setShowLogin] = useState(true)
  const [bootReady, setBootReady] = useState(false)
  const [phaseHint, setPhaseHint] = useState('boot')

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
        const [onboarding, loginType] = await Promise.all([
          AsyncStorage.getItem('onboarding-done'),
          AsyncStorage.getItem('login-type'),
        ])
        if (cancelled) return
        if (onboarding === 'yes') setShowOnboarding(false)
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

  useEffect(() => {
    if (!data.loaded || !bootReady) setPhaseHint('loading')
    else if (showOnboarding) setPhaseHint('onboarding')
    else if (showLogin) setPhaseHint('login')
    else setPhaseHint('tabs')
  }, [data.loaded, bootReady, showOnboarding, showLogin])

  const shell = (child, stripLabel) => (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeContext.Provider value={theme}>
        <SafeAreaProvider>
          <StatusBar style='light' />
          <ErrorBoundary>
            <View style={{ flex: 1 }}>
              <DebugStrip label={stripLabel} />
              {child}
            </View>
          </ErrorBoundary>
        </SafeAreaProvider>
      </ThemeContext.Provider>
    </GestureHandlerRootView>
  )

  if (!data.loaded || !bootReady) {
    return shell(
      <View style={{ flex: 1, backgroundColor: '#0a0a1a', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: 'rgba(255,255,255,0.7)' }}>CLAIRTYAPP_V2 loading…</Text>
        <Text style={{ color: 'rgba(255,255,255,0.4)', marginTop: 8, fontSize: 12 }}>
          data.loaded={String(data.loaded)} bootReady={String(bootReady)}
        </Text>
      </View>,
      `phase=loading · ${phaseHint}`
    )
  }

  const { currentWallpaper } = wallpaper
  const wallpaperSource = currentWallpaper?.isLocal
    ? require('./assets/wallpaper.png')
    : currentWallpaper?.uri
      ? { uri: currentWallpaper.uri }
      : require('./assets/wallpaper.png')

  if (showOnboarding) {
    console.log('[CLAIRTYAPP_V2] phase=onboarding')
    return shell(
      <OnboardingScreen onDone={() => setShowOnboarding(false)} />,
      'phase=onboarding'
    )
  }

  if (showLogin) {
    console.log('[CLAIRTYAPP_V2] phase=login — opaque LoginScreen')
    return shell(
      <LoginScreen
        onLogin={(name) => {
          AsyncStorage.setItem('user-name', name)
          profile.reloadProfile()
          setShowLogin(false)
        }}
      />,
      'phase=login'
    )
  }

  console.log('[CLAIRTYAPP_V2] rendering tabs shell')
  return shell(
    <View style={{ flex: 1, backgroundColor: '#12121a' }}>
      {/* Wallpaper stays UNDER opaque scenes — never covers Home UI */}
      <Image source={wallpaperSource} style={[StyleSheet.absoluteFillObject, { zIndex: 0, opacity: 0.35 }]} resizeMode='cover' />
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
    </View>,
    'phase=tabs (Home should show second strip)'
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
