import { useParams, useLocation } from "wouter";
import { useGetBlogPost } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock } from "lucide-react";

export function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const { data: post, isLoading, error } = useGetBlogPost(params.slug ?? "");

  if (isLoading) {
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

  if (error || !post) {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto w-full">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <p className="text-[var(--color-error-text)] mb-4">Post not found</p>
          <Button variant="ghost" onClick={() => setLocation("/blog")} className="text-[var(--color-text-secondary)]">
            Back to blog
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="blog-post-page" className="p-6 md:p-10 max-w-3xl mx-auto w-full">
      <Button
        data-testid="back-to-blog"
        variant="ghost"
        onClick={() => setLocation("/blog")}
        className="mb-8 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] gap-2 -ml-2"
      >
        <ArrowLeft className="w-4 h-4" /> Blog
      </Button>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--color-brand-subtle)] text-[var(--color-brand)] capitalize">
            {post.channel}
          </span>
          <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-tertiary)]">
            <Clock className="w-3.5 h-3.5" /> {post.readingTimeMinutes} min read
          </span>
          <span className="text-sm text-[var(--color-text-tertiary)]">{post.publishedAt}</span>
        </div>
        <h1 data-testid="post-title" className="text-3xl font-bold text-[var(--color-text-primary)] leading-tight mb-4">{post.title}</h1>
        <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed">{post.excerpt}</p>
      </div>

      <hr className="border-[var(--color-border-default)] mb-8" />

      <div
        data-testid="blog-post-body"
        className="prose prose-invert max-w-none text-[var(--color-text-primary)]"
        style={{
          "--tw-prose-body": "var(--color-text-secondary)",
          "--tw-prose-headings": "var(--color-text-primary)",
          "--tw-prose-code": "var(--color-brand-accent)",
          "--tw-prose-pre-bg": "var(--color-bg-elevated)",
          "--tw-prose-links": "var(--color-brand)",
        } as React.CSSProperties}
      >
        <pre className="whitespace-pre-wrap text-sm text-[var(--color-text-secondary)] leading-relaxed font-sans">
          {post.body}
        </pre>
      </div>

      <div className="mt-12 flex gap-2 flex-wrap">
        {post.tags?.map(t => (
          <span key={t} className="text-xs px-3 py-1 rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] text-[var(--color-text-tertiary)]">{t}</span>
        ))}
      </div>
    </div>
  );
}
