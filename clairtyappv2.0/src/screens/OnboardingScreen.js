import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// CLAIRTYAPP_V2 — opaque onboarding (no Swiper blank / no glass)
export default function OnboardingScreen({ onDone }) {
  useEffect(() => {
    console.log('[CLAIRTYAPP_V2] OnboardingScreen mounted (opaque solid)')
  }, [])

  const handleDone = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (_) {}
    await AsyncStorage.setItem('onboarding-done', 'yes')
    onDone()
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
        <View style={styles.body}>
          <Text style={styles.emoji}>🧠</Text>
          <Text style={styles.title}>Welcome to Clarity</Text>
          <Text style={styles.sub}>CLAIRTYAPP_V2 · your daily mental clarity coach</Text>
          <Text style={styles.desc}>
            Track science-backed habits, build a streak, and meet your AI coach.
          </Text>
        </View>

        <Pressable onPress={handleDone} style={styles.btn} accessibilityRole='button'>
          <Text style={styles.btnText}>Get started →</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#12121a',
    paddingTop: 52,
  },
  safe: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'space-between',
    paddingBottom: 36,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1c1c28',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 24,
    marginVertical: 16,
  },
  emoji: { fontSize: 64, marginBottom: 20 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  sub: {
    fontSize: 14,
    color: '#c4b5fd',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 14,
  },
  desc: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    lineHeight: 22,
  },
  btn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#a78bfa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#0a0a12',
    fontSize: 17,
    fontWeight: '800',
  },
})
