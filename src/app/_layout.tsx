import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'MythOS' }} />
        <Stack.Screen name="canon" options={{ title: 'Canon' }} />
        <Stack.Screen name="desires" options={{ title: 'Desires' }} />
        <Stack.Screen name="companion" options={{ title: 'Companion Test' }} />
      </Stack>
    </>
  );
}
