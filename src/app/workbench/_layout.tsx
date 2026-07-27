import { Stack } from 'expo-router';

export default function WorkbenchLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Workbench' }} />
      <Stack.Screen name="arc/[id]" options={{ title: 'Edit Arc' }} />
    </Stack>
  );
}
