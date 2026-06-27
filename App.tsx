import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CheckInProvider } from '@/context/CheckInContext';
import { RootNavigator } from '@/navigation';

export default function App() {
  return (
    <SafeAreaProvider>
      <CheckInProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </CheckInProvider>
    </SafeAreaProvider>
  );
}
