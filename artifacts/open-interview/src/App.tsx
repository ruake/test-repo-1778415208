import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { HomePage } from "@/pages/home";
import { PracticePage } from "@/pages/practice";
import { ChannelsPage } from "@/pages/channels";
import { ChannelDetailPage } from "@/pages/channel-detail";
import { LearnPage } from "@/pages/learn";
import { LearningPathPage } from "@/pages/learning-path";
import { CertificationPage } from "@/pages/certification";
import { FlashcardsPage } from "@/pages/flashcards";
import { BlogPage } from "@/pages/blog";
import { BlogPostPage } from "@/pages/blog-post";
import { ProfilePage } from "@/pages/profile";
import { HistoryPage } from "@/pages/history";
import { BookmarksPage } from "@/pages/bookmarks";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Layout>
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
        <Route component={NotFound} />
      </Switch>
    </Layout>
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
