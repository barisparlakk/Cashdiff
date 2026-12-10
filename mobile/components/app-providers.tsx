import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PropsWithChildren } from 'react'
import { NetworkProvider } from '@/features/network/network-provider'
import { ThemeProvider } from '@/features/theme/theme-provider'
import { SeekerWalletProvider } from '@/components/seeker-wallet-provider'
import { AppConfig } from '@/constants/app-config'

const queryClient = new QueryClient()
export function AppProviders({ children }: PropsWithChildren) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <NetworkProvider
          networks={AppConfig.networks}
          render={({ selectedNetwork }) => (
            <SeekerWalletProvider cluster={selectedNetwork} identity={AppConfig.identity}>
              {children}
            </SeekerWalletProvider>
          )}
        />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
