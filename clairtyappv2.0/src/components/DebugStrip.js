import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Always-visible red banner — if you see this, JS mounted past the blank gate. CLAIRTYAPP_V2_UI */
export default function DebugStrip({ label }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.strip, { paddingTop: Math.max(insets.top, 4) }]} pointerEvents='none'>
      <Text style={styles.text} numberOfLines={2}>
        CLAIRTYAPP_V2_UI · {label || 'mounted'}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: '#dc2626',
    paddingBottom: 6,
    paddingHorizontal: 10,
  },
  text: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
})
