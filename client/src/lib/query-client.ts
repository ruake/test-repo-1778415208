import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,         // static files never go stale
      gcTime: 1000 * 60 * 60,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
})

export const fetchers = {
  channels:       ()             => fetch('/data/meta/channels.json').then((r) => r.json()),
  questions:      (ch: string)   => fetch(`/data/questions/${ch}.json`).then((r) => r.json()),
  certifications: ()             => fetch('/data/certifications.json').then((r) => r.json()),
  learningPaths:  ()             => fetch('/data/learning-paths.json').then((r) => r.json()),
  blogPosts:      ()             => fetch('/data/blog-posts.json').then((r) => r.json()),
  blogPost:       (slug: string) => fetch(`/data/blog/slugs/${slug}.json`).then((r) => r.json()),
  challenges:     ()             => fetch('/data/coding-challenges.json').then((r) => r.json()),
  flashcards:     ()             => fetch('/data/flashcards/all.json').then((r) => r.json()),
}
