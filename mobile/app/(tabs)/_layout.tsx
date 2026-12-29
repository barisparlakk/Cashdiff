import { Tabs } from 'expo-router'
import { View } from 'react-native'
import { NetworkTag, Wordmark } from '@/components/wordmark'
import { t } from '@/constants/copy'
import { fonts } from '@/constants/theme'
import { useTheme } from '@/features/theme/theme-provider'

export default function TabsLayout() {
  const { colors } = useTheme()
  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.headerBg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.medium, fontSize: 22 },
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        // Text tabs: no icons, the current one is ink.
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        tabBarItemStyle: { justifyContent: 'center', minHeight: 48 },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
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
          title: t.tabs.purchases,
        }}
      />
      <Tabs.Screen name="refunds" options={{ title: t.tabs.refunds }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings }} />
    </Tabs>
  )
}
