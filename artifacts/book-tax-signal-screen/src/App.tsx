import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Shell } from '@/components/screen/shell';
import Check from '@/pages/check';
import Highest from '@/pages/highest';
import Lookup from '@/pages/lookup';
import Method from '@/pages/method';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Shell>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={Lookup} />
              <Route path="/company/:cik" component={Lookup} />
              <Route path="/check" component={Check} />
              <Route path="/highest" component={Highest} />
              <Route path="/method" component={Method} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
        </Shell>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
