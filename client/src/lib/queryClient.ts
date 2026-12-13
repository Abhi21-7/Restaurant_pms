import { MutationCache, QueryClient } from '@tanstack/react-query'
import { notifyError } from './toast'

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      notifyError(errorMessage(error))
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
