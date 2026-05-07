import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { lazy, Suspense, useEffect, Component, type ReactNode } from "react";
import { useRenderTiming, startTiming, trackPageLoad } from "@/lib/performance";
import { trackPageView } from "@/lib/analytics";

const HomePage          = lazy(() => import("@/pages/home").then(m => ({ default: m.HomePage })));
const PracticePage      = lazy(() => import("@/pages/practice").then(m => ({ default: m.PracticePage })));
const ChannelsPage      = lazy(() => import("@/pages/channels").then(m => ({ default: m.ChannelsPage })));
const ChannelDetailPage = lazy(() => import("@/pages/channel-detail").then(m => ({ default: m.ChannelDetailPage })));
const LearnPage         = lazy(() => import("@/pages/learn").then(m => ({ default: m.LearnPage })));
const LearningPathPage  = lazy(() => import("@/pages/learning-path").then(m => ({ default: m.LearningPathPage })));
const CertificationPage = lazy(() => import("@/pages/certification").then(m => ({ default: m.CertificationPage })));
const FlashcardsPage    = lazy(() => import("@/pages/flashcards").then(m => ({ default: m.FlashcardsPage })));
const BlogPage          = lazy(() => import("@/pages/blog").then(m => ({ default: m.BlogPage })));
const BlogPostPage      = lazy(() => import("@/pages/blog-post").then(m => ({ default: m.BlogPostPage })));
const ProfilePage       = lazy(() => import("@/pages/profile").then(m => ({ default: m.ProfilePage })));
const HistoryPage       = lazy(() => import("@/pages/history").then(m => ({ default: m.HistoryPage })));
const BookmarksPage     = lazy(() => import("@/pages/bookmarks").then(m => ({ default: m.BookmarksPage })));
const NotFoundPage      = lazy(() => import("@/pages/not-found"));

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location]);
  return null;
}

function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "200px" }}>
      <div style={{ width: 32, height: 32, border: "3px solid var(--border)", borderTopColor: "var(--brand)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    </div>
  );
}

interface ErrorBoundaryProps { children: ReactNode }
interface ErrorBoundaryState { hasError: boolean; error: Error | null }

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "var(--color-bg-base)", color: "var(--color-text-primary)", flexDirection: "column", gap: "16px", padding: "24px" }}>
          <h2 style={{ fontSize: "24px", fontWeight: 700 }}>Something went wrong</h2>
          <p style={{ color: "var(--color-text-secondary)", maxWidth: "400px", textAlign: "center" }}>An unexpected error occurred. Please try refreshing the page.</p>
          <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = "/"; }} style={{ padding: "8px 24px", borderRadius: "8px", background: "var(--color-brand)", color: "#fff", border: "none", cursor: "pointer", fontWeight: 600 }}>Return Home</button>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

function Router() {
  const [location] = useLocation();

  useEffect(() => {
    const startTime = startTiming();
    trackPageLoad(location, startTime);
    trackPageView(location);
  }, [location]);

  return (
    <Layout>
      <ScrollToTop />
      <Suspense fallback={<Spinner />}>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/practice" component={PracticePage} />
          <Route path="/practice/:id" component={PracticePage} />
          <Route path="/channels" component={ChannelsPage} />
          <Route path="/channels/:id" component={ChannelDetailPage} />
          <Route path="/learn" component={LearnPage} />
          <Route path="/learn/paths/:id" component={LearningPathPage} />
          <Route path="/learn/certs/:id" component={CertificationPage} />
          <Route path="/flashcards" component={FlashcardsPage} />
          <Route path="/blog" component={BlogPage} />
          <Route path="/blog/:slug" component={BlogPostPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route path="/history" component={HistoryPage} />
          <Route path="/bookmarks" component={BookmarksPage} />
          <Route component={NotFoundPage} />
        </Switch>
      </Suspense>
    </Layout>
  );
}

function App() {
  useRenderTiming("App");
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ErrorBoundary>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </ErrorBoundary>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
