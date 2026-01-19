import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen bg-background">
          <main className="flex min-h-screen flex-col items-center justify-center p-8">
            <h1 className="text-4xl font-bold text-center text-foreground">
              OMS Dashboard - Ready for Development
            </h1>
            <p className="mt-4 text-muted-foreground">
              React + TypeScript + Vite + TanStack Query + Zustand + Shadcn/ui
            </p>
          </main>
        </div>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
