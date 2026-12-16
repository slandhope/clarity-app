import Constants, { ExecutionEnvironment } from 'expo-constants'
import { View } from 'react-native'

// CLAIRTYAPP_V2_UI — never use GlassView in Expo Go: isGlassEffectAPIAvailable()
// can be true while children render invisible (looks like a blank wallpaper screen).
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient

export default function GlassCard({ children, style, padding = 16, borderRadius = 20 }) {
  // Always solid in Expo Go; also skip glass elsewhere for reliability unless you rebuild.
  const useGlass = false && !isExpoGo

  if (useGlass) {
    // kept for future native builds — intentionally unreachable in this snapshot
    return null
  }

  return (
    <View
      style={[
        {
          borderRadius,
          padding,
          marginBottom: 16,
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.18)',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}
