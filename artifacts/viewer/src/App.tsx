import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/AppShell";
import HomePage from "@/pages/Home";
import SerialListPage from "@/pages/SerialList";
import SearchPage from "@/pages/Search";
import FavoritesPage from "@/pages/Favorites";
import ProfilePage from "@/pages/Profile";
import MovieDetailPage from "@/pages/MovieDetail";
import SeriesDetailPage from "@/pages/SeriesDetail";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/:botId">
        <AppShell>
          <HomePage />
        </AppShell>
      </Route>
      <Route path="/:botId/serial">
        <AppShell>
          <SerialListPage />
        </AppShell>
      </Route>
      <Route path="/:botId/search">
        <AppShell>
          <SearchPage />
        </AppShell>
      </Route>
      <Route path="/:botId/favorites">
        <AppShell>
          <FavoritesPage />
        </AppShell>
      </Route>
      <Route path="/:botId/profile">
        <AppShell>
          <ProfilePage />
        </AppShell>
      </Route>
      <Route path="/:botId/movie/:movieId">
        <AppShell hideHeader hideNav>
          <MovieDetailPage />
        </AppShell>
      </Route>
      <Route path="/:botId/series/:seriesId">
        <AppShell hideHeader hideNav>
          <SeriesDetailPage />
        </AppShell>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
