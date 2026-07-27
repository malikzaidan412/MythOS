import { Stack } from 'expo-router';

export default function PlatformLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Platform' }} />
      <Stack.Screen name="arc/[id]" options={{ title: 'Arc' }} />
    </Stack>
  );
}
