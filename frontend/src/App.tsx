import '@/config'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'

import { queryCachePolicy } from '@/lib/queryCachePolicy'
import { router } from '@/router'

// The app shell (nav + layout) is rendered by router.tsx from
// `@/components/layout/AppShell`, the single layout/nav implementation (#1943).
// App only provides data and routing providers, so it has no shell import.

export function AppFallback() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      Loading…
    </div>
  )
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: queryCachePolicy.staleTime,
      gcTime: queryCachePolicy.gcTime,
      retry: queryCachePolicy.retry,
      refetchOnWindowFocus: queryCachePolicy.refetchOnWindowFocus
    },
    mutations: {
      retry: queryCachePolicy.mutationRetry
    }
  }
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<AppFallback />}>
        <RouterProvider router={router} />
      </Suspense>
    </QueryClientProvider>
  )
}
