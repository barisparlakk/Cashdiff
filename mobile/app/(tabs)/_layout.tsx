import { Tabs } from 'expo-router'
import { View } from 'react-native'
import { TabIcon } from '@/components/tab-icon'
import { NetworkTag, Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { brandFont } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

export default function TabsLayout() {
  const { colors } = useTheme()
  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.headerBg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: brandFont, fontSize: 22 },
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.tabBarBg, borderTopColor: colors.line },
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
