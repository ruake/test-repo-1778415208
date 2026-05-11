import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, ArrowRight, AlertCircle } from "lucide-react";
import { CHANNEL_COLORS } from "../lib/constants";
import { useProgressStore } from "../store/progress.store";
import { filterByInterestedChannels } from "../hooks/use-channel-filter";

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  channel: string;
  readingTimeMinutes: number;
  publishedAt: string;
  tags?: string[];
}

function channelLabel(channel: string): string {
  return channel.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const interestedChannels = useProgressStore(s => s.interestedChannels);

  const filteredPostsByInterest = useMemo(
    () => filterByInterestedChannels(posts, interestedChannels),
    [posts, interestedChannels]
  );

  const channels = [...new Set(filteredPostsByInterest.map(p => p.channel))].sort();

  const fetchPosts = useCallback(async (retries = 3) => {
    setIsLoading(true);
    setError(null);
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const fetchBase = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
        const response = await fetch(`${fetchBase}/data/blog-posts.json`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: Failed to load blog posts`);
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error('Invalid data format: expected an array of blog posts');
        }
        setPosts(data);
        setIsLoading(false);
        return;
      } catch (err) {
        if (attempt === retries - 1) {
          setError(err instanceof Error ? err.message : 'An unknown error occurred');
          setIsLoading(false);
        } else {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const filteredPosts = useMemo(() => filteredPostsByInterest.filter(post => {
    const matchesSearch = !searchQuery ||
      (post.title?.toLowerCase() ?? '').includes(searchQuery.toLowerCase()) ||
      (post.excerpt?.toLowerCase() ?? '').includes(searchQuery.toLowerCase()) ||
      post.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesChannel = !channelFilter || post.channel === channelFilter;
    return matchesSearch && matchesChannel;
  }), [filteredPostsByInterest, searchQuery, channelFilter]);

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

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto w-full">
        <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <AlertCircle className="w-10 h-10 text-[var(--color-text-tertiary)] mb-3" aria-hidden="true" />
          <p className="text-[var(--color-text-secondary)]">Failed to load blog posts</p>
          <p className="text-sm text-[var(--color-text-tertiary)] mt-1">{error}</p>
          <button
            onClick={() => fetchPosts()}
            className="mt-4 px-4 py-2 rounded-lg bg-[var(--color-brand)] text-white hover:opacity-90 transition-opacity text-sm"
          >
            Retry
          </button>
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
           value={searchQuery}
           onChange={e => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] text-[16px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:outline-none focus:border-[var(--color-brand)]"
         />
          <select
            data-testid="blog-filter"
            value={channelFilter}
            onChange={e => setChannelFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] text-[16px] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-brand)]"
          >
            <option value="">All Channels</option>
            {channels.map(ch => (
              <option key={ch} value={ch}>{channelLabel(ch)}</option>
            ))}
           </select>
       </div>

       {filteredPosts.length === 0 ? (
         <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-[var(--color-border-default)] rounded-2xl">
           <p className="text-[var(--color-text-secondary)]">No posts found</p>
           <p className="text-sm text-[var(--color-text-tertiary)] mt-1">Try adjusting your search or filter</p>
         </div>
       ) : (
         <div data-testid="blog-posts-list" className="space-y-4">
           {filteredPosts.map(post => (
            <Link href={`/blog/${post.slug}`} key={post.slug}>
              <div data-testid={`blog-post-${post.slug}`} className="group bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-overlay)] transition-[border-color,background-color] duration-150 cursor-pointer">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-3">
                       <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${CHANNEL_COLORS[post.channel] ?? "bg-[var(--color-bg-subtle)] text-[var(--color-text-tertiary)]"}`}>
                         {channelLabel(post.channel)}
                       </span>
                      <span className="flex items-center gap-1 text-xs text-[var(--color-text-tertiary)]">
                        <Clock className="w-3 h-3" aria-hidden="true" /> {post.readingTimeMinutes} min read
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
                  <ArrowRight className="w-5 h-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors shrink-0 mt-1" aria-hidden="true" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
