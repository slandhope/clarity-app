import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { useEffect, useState } from 'react'
import { Alert, Platform } from 'react-native'
import { apiCall } from '../utils/api'

// @kingstinct/react-native-healthkit depends on react-native-nitro-modules,
// which is NOT available in Expo Go. Never import it at module top-level.
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient

function getHealthKit() {
  if (isExpoGo || Platform.OS !== 'ios') return null
  try {
    return require('@kingstinct/react-native-healthkit')
  } catch (e) {
    console.log('HealthKit unavailable:', e.message)
    return null
  }
}

export function useFitnessData(toggleHabit, todayHabits) {
  const [connected, setConnected] = useState(false)
  const [steps, setSteps] = useState(0)
  const [sleepHours, setSleepHours] = useState(0)
  const [activeMinutes, setActiveMinutes] = useState(0)

  useEffect(() => {
    AsyncStorage.getItem('health-connected').then(val => {
      if (val === 'true' && getHealthKit()) {
        setConnected(true)
        fetchData()
      }
    })
  }, [])

  useEffect(() => {
    if (connected) fetchData()
  }, [connected])

  const syncToServer = async (stepCount, sleep) => {
    try {
      const userId = await AsyncStorage.getItem('user-id')
      if (!userId) return
      await apiCall('/api/sync', {
        method: 'POST',
        body: JSON.stringify({
          userId,
          steps: stepCount,
          sleepHours: sleep
        })
      })
      console.log('fitness synced to server:', stepCount, 'steps')
    } catch (e) {
      console.log('fitness sync failed:', e.message)
    }
  }

  const connectFitness = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert('Not supported', 'Apple Health is only available on iOS')
      return
    }

    const HK = getHealthKit()
    if (!HK) {
      Alert.alert(
        'Needs a development build',
        'Apple Health is not available in Expo Go. Build a custom dev client (eas build --profile development --platform ios) to enable it.'
      )
      return
    }

    try {
      const available = await HK.isHealthDataAvailable()
      if (!available) {
        Alert.alert('Not available', 'Apple Health is not available on this device')
        return
      }

      await HK.requestAuthorization({
        toRead: [
          'HKQuantityTypeIdentifierStepCount',
          'HKQuantityTypeIdentifierActiveEnergyBurned',
          'HKQuantityTypeIdentifierHeartRate',
          'HKCategoryTypeIdentifierSleepAnalysis',
        ]
      })

      await AsyncStorage.setItem('health-connected', 'true')
      setConnected(true)
      Alert.alert('✅ Connected!', 'Apple Health connected successfully!')

    } catch (e) {
      console.log('health error:', e.message)
      Alert.alert('Error', e.message)
    }
  }

  const fetchData = async () => {
    const HK = getHealthKit()
    if (!HK) return

    try {
      const now = new Date()
      const startOfDay = new Date(now)
      startOfDay.setHours(0, 0, 0, 0)

      const stepSamples = await HK.queryQuantitySamples(
        'HKQuantityTypeIdentifierStepCount',
        {
          from: startOfDay,
          to: now,
          unit: 'count'
        }
      )

      let totalSteps = 0
      if (stepSamples && stepSamples.length > 0) {
        totalSteps = Math.round(
          stepSamples.reduce((sum, s) => sum + s.quantity, 0)
        )
      }
      setSteps(totalSteps)

      if (totalSteps > 8000 && !todayHabits?.includes('exercise')) {
        toggleHabit?.('exercise')
        Alert.alert('🎉 Auto-checked!', 'Exercise habit checked — 8,000 steps!')
      }

      const hrSamples = await HK.queryQuantitySamples(
        'HKQuantityTypeIdentifierHeartRate',
        { from: startOfDay, to: now, unit: 'count/min' }
      )
      if (hrSamples && hrSamples.length > 0) {
        const latest = hrSamples[hrSamples.length - 1]
        console.log('Heart rate:', Math.round(latest.quantity))
      }

      const energySamples = await HK.queryQuantitySamples(
        'HKQuantityTypeIdentifierActiveEnergyBurned',
        { from: startOfDay, to: now, unit: 'kcal' }
      )
      let totalCalories = 0
      if (energySamples && energySamples.length > 0) {
        totalCalories = Math.round(
          energySamples.reduce((sum, s) => sum + s.quantity, 0)
        )
        setActiveMinutes(Math.round(totalCalories / 10))
      }

      const sleepStart = new Date()
      sleepStart.setDate(sleepStart.getDate() - 1)
      sleepStart.setHours(18, 0, 0, 0)

      const sleepSamples = await HK.queryCategorySamples(
        'HKCategoryTypeIdentifierSleepAnalysis',
        { from: sleepStart, to: now }
      )

      let totalSleepMs = 0
      if (sleepSamples && sleepSamples.length > 0) {
        sleepSamples.forEach(sample => {
          if (sample.value === 1 || sample.value === 2) {
            const start = new Date(sample.startDate).getTime()
            const end = new Date(sample.endDate).getTime()
            totalSleepMs += (end - start)
          }
        })
      }
      const sleepHoursTotal = parseFloat((totalSleepMs / (1000 * 60 * 60)).toFixed(1))
      setSleepHours(sleepHoursTotal)

      if (sleepHoursTotal >= 7 && !todayHabits?.includes('sleep')) {
        toggleHabit?.('sleep')
      }

      await syncToServer(totalSteps, sleepHoursTotal)

    } catch (e) {
      console.log('fetch error:', e.message)
    }
  }

  return { connected, steps, sleepHours, activeMinutes, connectFitness, fetchData }
}
