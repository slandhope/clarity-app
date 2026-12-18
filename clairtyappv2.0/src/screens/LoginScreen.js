import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import * as Haptics from 'expo-haptics'
import { useEffect, useState } from 'react'
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { login } from '../utils/api'

// CLAIRTYAPP_V2 — opaque login (no glass / no wallpaper-only blank)
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient

async function getOrCreateUserId() {
  let uid = await AsyncStorage.getItem('user-id')
  if (uid && !uid.includes('-')) {
    await AsyncStorage.removeItem('user-id')
    await AsyncStorage.removeItem('auth-token')
    uid = null
  }
  if (!uid) {
    uid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0
      const v = c === 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
    await AsyncStorage.setItem('user-id', uid)
  }
  return uid
}

export default function LoginScreen({ onLogin }) {
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    console.log('[CLAIRTYAPP_V2] LoginScreen mounted (opaque solid)')
  }, [])

  const finishLogin = async (firstName, loginType) => {
    const userId = await getOrCreateUserId()
    const loggedIn = await login(userId, firstName, loginType)
    if (!loggedIn) {
      console.warn('[CLAIRTYAPP_V2] server login failed; continuing locally as', loginType)
    }
    onLogin(firstName)
    return true
  }

  const handleAppleLogin = async () => {
    try {
      setLoading(true)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      // Lazy-load Apple auth so a missing native module cannot blank this screen
      let AppleAuthentication
      try {
        AppleAuthentication = require('expo-apple-authentication')
      } catch (e) {
        Alert.alert('Apple Sign-In unavailable', 'Use Continue as guest.')
        setLoading(false)
        return
      }
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      })
      const firstName = credential.fullName?.givenName || 'User'
      await AsyncStorage.setItem('user-name', firstName)
      await AsyncStorage.setItem('user-email', credential.email || '')
      await AsyncStorage.setItem('login-type', 'apple')
      await finishLogin(firstName, 'apple')
    } catch (e) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Error', 'Apple login failed. Try Continue as guest.')
      }
    }
    setLoading(false)
  }

  const handleGuestLogin = async () => {
    try {
      setLoading(true)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      await AsyncStorage.setItem('user-name', 'Guest')
      await AsyncStorage.setItem('login-type', 'guest')
      await finishLogin('Guest', 'guest')
    } catch (e) {
      Alert.alert('Error', 'Could not continue as guest.')
    }
    setLoading(false)
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
        <View style={styles.hero}>
          <View style={styles.logoMark}>
            <Text style={styles.logoIcon}>✦</Text>
          </View>
          <Text style={styles.appName}>CLARITY</Text>
          <Text style={styles.tagline}>CLAIRTYAPP_V2 · opaque login</Text>
        </View>

        <View style={styles.panel}>
          <TouchableOpacity
            onPress={handleGuestLogin}
            style={[styles.btn, styles.btnGuest]}
            activeOpacity={0.85}
            disabled={loading}
          >
            <Text style={styles.btnGuestText}>
              {loading ? 'Starting…' : 'Continue as guest'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleAppleLogin}
            style={[styles.btn, styles.btnApple]}
            activeOpacity={0.85}
            disabled={loading}
          >
            <Text style={styles.btnAppleText}>Continue with Apple</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Needs a development build',
                'Google Sign-In is not available in Expo Go. Use Continue as guest.'
              )
            }
            style={[styles.btn, styles.btnMuted]}
            activeOpacity={0.85}
            disabled={loading}
          >
            <Text style={styles.btnMutedText}>Continue with Google (dev build)</Text>
          </TouchableOpacity>

          {isExpoGo ? (
            <Text style={styles.hint}>Expo Go · guest is the fastest path</Text>
          ) : null}
        </View>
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
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    paddingTop: 48,
  },
  logoMark: {
    width: 88,
    height: 88,
    borderRadius: 22,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoIcon: { fontSize: 36, color: '#fff', fontWeight: '700' },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 6,
    color: '#fff',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 13,
    color: '#c4b5fd',
    fontWeight: '700',
  },
  panel: {
    backgroundColor: '#1c1c28',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    padding: 20,
    marginBottom: 28,
    gap: 12,
  },
  btn: {
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGuest: {
    backgroundColor: '#a78bfa',
  },
  btnGuestText: {
    color: '#0a0a12',
    fontSize: 17,
    fontWeight: '800',
  },
  btnApple: {
    backgroundColor: '#fff',
  },
  btnAppleText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  btnMuted: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  btnMutedText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
})
