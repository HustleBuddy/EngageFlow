/**
 * Application providers.
 *
 * Sets up TanStack Query, error boundary, and telemetry context
 * for the entire widget application.
 */

import { type ReactNode, useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WidgetErrorBoundary } from '@/shared/components/ErrorBoundary';

type ProvidersProps = {
  readonly children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5000,
            retry: 2,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
    [],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <WidgetErrorBoundary feature="widget-root">
        {children}
      </WidgetErrorBoundary>
    </QueryClientProvider>
  );
}
