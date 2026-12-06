import { Tabs } from 'expo-router'
import { t } from '@/constants/copy'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#1b6b30', tabBarIconStyle: { display: 'none' } }}>
      <Tabs.Screen name="index" options={{ title: t.tabs.purchases }} />
      <Tabs.Screen name="refunds" options={{ title: t.tabs.refunds }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings }} />
    </Tabs>
  )
}
