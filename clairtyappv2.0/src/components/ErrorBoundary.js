import React from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

/** Full-screen catch for render crashes (Expo Go blank wallpaper). CLAIRTYAPP_V2_UI */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[CLAIRTYAPP_V2] ErrorBoundary', error?.message, info?.componentStack)
  }

  render() {
    if (this.state.error) {
      const msg = this.state.error?.message || String(this.state.error)
      const stack = this.state.error?.stack || ''
      return (
        <View style={styles.wrap}>
          <Text style={styles.title}>CLAIRTYAPP_V2 crash</Text>
          <Text style={styles.hint}>Copy this into Metro / chat:</Text>
          <ScrollView style={styles.box}>
            <Text style={styles.mono} selectable>
              {msg}
              {'\n\n'}
              {stack}
            </Text>
          </ScrollView>
        </View>
      )
    }
    return this.props.children
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#1a0000', padding: 20, paddingTop: 56 },
  title: { color: '#ff6b6b', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  hint: { color: 'rgba(255,255,255,0.7)', marginBottom: 12 },
  box: { flex: 1, backgroundColor: '#000', borderRadius: 12, padding: 12 },
  mono: { color: '#ffb4b4', fontSize: 12, fontFamily: 'Courier' },
})
