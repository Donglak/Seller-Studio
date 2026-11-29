import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { AuthProvider } from '@/core/auth/AuthProvider'
import { IdentitySync } from '@/core/analytics/IdentitySync'
import { router } from '@/app/router/router'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

export function Providers() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <IdentitySync />
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  )
}
