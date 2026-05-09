import { lazy, Suspense, useEffect } from 'react'
import { Router, Route, Switch, useLocation } from 'wouter'
import { AppShell } from './components/layout/AppShell'
import { ExamLayout } from './components/layout/ExamLayout'
import { SearchModal } from './components/domain/search/SearchModal'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { useUIStore } from './store/ui.store'

const HomePage           = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })))
const PracticePage       = lazy(() => import('./pages/PracticePage').then(m => ({ default: m.PracticePage })))
const ChannelsPage       = lazy(() => import('./pages/ChannelsPage').then(m => ({ default: m.ChannelsPage })))
const ChannelDetailPage  = lazy(() => import('./pages/ChannelDetailPage').then(m => ({ default: m.ChannelDetailPage })))
const LearnPage          = lazy(() => import('./pages/LearnPage').then(m => ({ default: m.LearnPage })))
const LearningPathPage   = lazy(() => import('./pages/LearningPathPage').then(m => ({ default: m.LearningPathPage })))
const CertificationPage  = lazy(() => import('./pages/CertificationPage').then(m => ({ default: m.CertificationPage })))
const FlashcardsPage     = lazy(() => import('./pages/FlashcardsPage').then(m => ({ default: m.FlashcardsPage })))
const BlogPage           = lazy(() => import('./pages/BlogPage').then(m => ({ default: m.BlogPage })))
const BlogPostPage       = lazy(() => import('./pages/BlogPostPage').then(m => ({ default: m.BlogPostPage })))
const ProfilePage        = lazy(() => import('./pages/ProfilePage').then(m => ({ default: m.ProfilePage })))
const HistoryPage        = lazy(() => import('./pages/HistoryPage').then(m => ({ default: m.HistoryPage })))
const BookmarksPage      = lazy(() => import('./pages/BookmarksPage').then(m => ({ default: m.BookmarksPage })))
const NotFoundPage       = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })))

function Spinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-base)' }}>
      <div style={{ width: 32, height: 32, border: '2px solid var(--brand)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
    </div>
  )
}

function Routes() {
  const [location] = useLocation()
  const isExam = location.includes('?mode=exam')
  const { openSearch, closeSearch, searchOpen } = useUIStore()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (searchOpen) closeSearch()
        else openSearch()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [openSearch, closeSearch, searchOpen])

  const content = (
    <ErrorBoundary>
      <Suspense fallback={<Spinner />}>
        <Switch>
          <Route path="/"                    component={HomePage} />
          <Route path="/practice"            component={PracticePage} />
          <Route path="/channels/:id"        component={ChannelDetailPage} />
          <Route path="/channels"            component={ChannelsPage} />
          <Route path="/learn/paths/:id"     component={LearningPathPage} />
          <Route path="/learn/certs/:id"     component={CertificationPage} />
          <Route path="/learn"               component={LearnPage} />
          <Route path="/flashcards"          component={FlashcardsPage} />
          <Route path="/blog/:slug"          component={BlogPostPage} />
          <Route path="/blog"                component={BlogPage} />
          <Route path="/profile"             component={ProfilePage} />
          <Route path="/history"             component={HistoryPage} />
          <Route path="/bookmarks"           component={BookmarksPage} />
          <Route                             component={NotFoundPage} />
        </Switch>
      </Suspense>
    </ErrorBoundary>
  )

  if (isExam) return <ExamLayout>{content}</ExamLayout>
  return <AppShell>{content}</AppShell>
}

export default function App() {
  return (
    <Router>
      <Routes />
      <SearchModal />
    </Router>
  )
}
