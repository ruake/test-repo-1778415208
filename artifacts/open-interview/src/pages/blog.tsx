import { useState } from "react";
import { useListBlogPosts } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, ArrowRight } from "lucide-react";

const difficultyColor: Record<string, string> = {
  "system-design": "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
  "backend": "bg-[var(--color-info-bg)] text-[var(--color-info-text)]",
  "frontend": "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  "kubernetes": "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
};

export function BlogPage() {
  const { data: posts, isLoading } = useListBlogPosts({ limit: 50 });

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <Skeleton className="h-8 w-32 mb-8 bg-[var(--color-bg-elevated)]" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl bg-[var(--color-bg-elevated)]" />)}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="blog-page" className="p-6 md:p-10 max-w-4xl mx-auto w-full">
      <div className="mb-10">
        <h1 data-testid="blog-heading" className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Blog</h1>
        <p className="text-[var(--color-text-secondary)]">In-depth articles on systems, engineering, and interview prep</p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <input
          data-testid="blog-search"
          type="search"
          placeholder="Search articles..."
          className="flex-1 px-4 py-2 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none focus:border-[var(--color-brand)]"
        />
        <select
          data-testid="blog-filter"
          className="px-4 py-2 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-brand)]"
        >
          <option value="">All Channels</option>
          <option value="system-design">System Design</option>
          <option value="backend">Backend</option>
          <option value="frontend">Frontend</option>
          <option value="kubernetes">Kubernetes</option>
        </select>
      </div>

      {(!posts || posts.length === 0) ? (
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <p className="text-[var(--color-text-secondary)]">No posts yet</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mt-1">Check back soon</p>
        </div>
      ) : (
        <div data-testid="blog-posts-list" className="space-y-4">
          {posts.map(post => (
            <Link href={`/blog/${post.slug}`} key={post.slug}>
              <div data-testid={`blog-post-${post.slug}`} className="group bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-overlay)] transition-all duration-150 cursor-pointer">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${difficultyColor[post.channel] ?? "bg-[var(--color-bg-subtle)] text-[var(--color-text-tertiary)]"}`}>
                        {post.channel}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-[var(--color-text-tertiary)]">
                        <Clock className="w-3 h-3" /> {post.readingTimeMinutes} min read
                      </span>
                      <span className="text-xs text-[var(--color-text-tertiary)]">{post.publishedAt}</span>
                    </div>
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)] group-hover:text-white mb-2 transition-colors">{post.title}</h2>
                    <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed line-clamp-2">{post.excerpt}</p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {post.tags?.map(t => (
                        <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-bg-subtle)] text-[var(--color-text-tertiary)]">{t}</span>
                      ))}
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors shrink-0 mt-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
