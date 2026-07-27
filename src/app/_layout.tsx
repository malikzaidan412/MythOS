import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            height: 72,
            paddingBottom: 12,
            paddingTop: 8,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="workbench" options={{ title: 'Workbench' }} />
        <Tabs.Screen name="platform" options={{ title: 'Platform' }} />
      </Tabs>
    </>
  );
}
