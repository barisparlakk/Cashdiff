import { Tabs } from 'expo-router'
import { View } from 'react-native'
import { TabIcon } from '@/components/tab-icon'
import { NetworkTag, Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { brandFont, colors } from '@/constants/theme'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: brandFont, fontSize: 22 },
        sceneStyle: { backgroundColor: colors.navy },
        tabBarActiveTintColor: colors.yellow,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.navyDeep, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerTitle: () => (
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
              <Wordmark />
              <NetworkTag label={t.brand.network} />
            </View>
          ),
          tabBarIcon: ({ color }) => <TabIcon color={color} name="purchases" />,
          title: t.tabs.purchases,
        }}
      />
      <Tabs.Screen
        name="refunds"
        options={{ tabBarIcon: ({ color }) => <TabIcon color={color} name="refunds" />, title: t.tabs.refunds }}
      />
      <Tabs.Screen
        name="settings"
        options={{ tabBarIcon: ({ color }) => <TabIcon color={color} name="settings" />, title: t.tabs.settings }}
      />
    </Tabs>
  )
}
