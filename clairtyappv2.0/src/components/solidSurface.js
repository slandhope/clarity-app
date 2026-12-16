import { View } from 'react-native'

/** Drop-in replacement for GlassView — always solid (Expo Go safe). CLAIRTYAPP_V2_UI */
export function SolidSurface({ children, style, glassEffectStyle, colorScheme, ...rest }) {
  return (
    <View
      {...rest}
      style={[
        {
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

export function isSolidSurfacePreferred() {
  return true
}
