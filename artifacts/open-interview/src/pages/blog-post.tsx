import { useParams, useLocation } from "wouter";
import { useState, useEffect, lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock } from "lucide-react";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { useProgressStore } from "../store/progress.store";
import { useUIStore } from "../store/ui.store";

const ReactMarkdown = lazy(() => import("react-markdown"));

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  channel: string;
  readingTimeMinutes: number;
  publishedAt: string;
  tags?: string[];
}

interface BlogPostPageState {
  post: BlogPost | null;
  isLoading: boolean;
  error: string | null;
}

export function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const [state, setState] = useState<BlogPostPageState>({ post: null, isLoading: true, error: null });
  const [readingProgress, setReadingProgress] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(false);
  const addXP = useProgressStore(s => s.addXP);
  const addXPToast = useUIStore(s => s.addXPToast);

  useEffect(() => {
    async function fetchPost() {
      setState({ post: null, isLoading: true, error: null });
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/blog-posts.json`);
        if (!response.ok) throw new Error(`Failed to fetch: ${response.status}`);
        const posts: BlogPost[] = await response.json();
        const post = posts.find(p => p.slug === params.slug) ?? null;
        if (!post) {
          setState({ post: null, isLoading: false, error: "Post not found" });
        } else {
          setState({ post, isLoading: false, error: null });
        }
      } catch (err) {
        setState({ post: null, isLoading: false, error: err instanceof Error ? err.message : "Failed to load post" });
      }
    }
    if (params.slug) fetchPost();
  }, [params.slug]);

  useEffect(() => {
    function updateReadingProgress() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setReadingProgress(progress);
    }
    window.addEventListener("scroll", updateReadingProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateReadingProgress);
  }, []);

  useEffect(() => {
    if (readingProgress >= 90 && state.post && !xpAwarded) {
      setXpAwarded(true);
      addXP(50);
      addXPToast(50, 'Read blog post');
    }
  }, [readingProgress, state.post, xpAwarded, addXP, addXPToast]);

  if (state.isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Skeleton className="h-4 w-24 mb-8 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-10 w-3/4 mb-4 bg-[var(--color-bg-elevated)]" />
        <Skeleton className="h-4 w-1/2 mb-12 bg-[var(--color-bg-elevated)]" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-4 w-full bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  if (state.error || !state.post) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <p className="text-[var(--color-error-text)] mb-4">{state.error || "Post not found"}</p>
          <Button variant="ghost" onClick={() => setLocation("/blog")} className="text-[var(--color-text-secondary)]">
            Back to blog
          </Button>
        </div>
      </div>
    );
  }

  const post = state.post;

  const sanitizeSchema = {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      pre: [...(defaultSchema.attributes?.pre ?? []), ["className"]],
      img: [...(defaultSchema.attributes?.img ?? []), "alt", "width", "height", "title"],
    },
  };

  return (
    <>
      <div className="fixed top-0 left-0 w-full h-1 z-50 bg-[var(--color-bg-elevated)]">
        <div
          className="h-full bg-[var(--color-brand)] transition-all duration-150"
          style={{ width: `${readingProgress}%` }}
        />
      </div>
      <div data-testid="blog-post-page" className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <Button
        data-testid="back-to-blog"
        variant="ghost"
        onClick={() => setLocation("/blog")}
        className="mb-8 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] gap-2 -ml-2"
        aria-label="Back to blog"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Blog
      </Button>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--color-brand-subtle)] text-[var(--color-brand)] capitalize">
            {post.channel}
          </span>
          <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-tertiary)]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {post.readingTimeMinutes} min read
          </span>
          <span className="text-sm text-[var(--color-text-tertiary)]">{post.publishedAt}</span>
        </div>
        <h1 data-testid="post-title" className="text-3xl font-bold text-[var(--color-text-primary)] leading-tight mb-4">{post.title}</h1>
        <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed">{post.excerpt}</p>
      </div>

      <hr className="border-[var(--color-border-default)] mb-8" />

      <div
        data-testid="blog-post-body"
        className="prose prose-invert prose-sm max-w-none text-[var(--color-text-primary)]"
        style={{
          "--tw-prose-body": "var(--color-text-secondary)",
          "--tw-prose-headings": "var(--color-text-primary)",
          "--tw-prose-code": "var(--color-brand-accent)",
          "--tw-prose-pre-bg": "var(--color-bg-elevated)",
          "--tw-prose-links": "var(--color-brand)",
        } as React.CSSProperties}
      >
        <Suspense fallback={<div className="animate-pulse h-4 bg-[var(--color-bg-elevated)] rounded" />}>
          <ReactMarkdown rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}>{post.body}</ReactMarkdown>
        </Suspense>
      </div>

      <div className="mt-12 flex gap-2 flex-wrap">
        {post.tags?.map(t => (
          <span key={t} className="text-xs px-3 py-1 rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] text-[var(--color-text-tertiary)]">{t}</span>
        ))}
      </div>
    </div>
  </>
);
}