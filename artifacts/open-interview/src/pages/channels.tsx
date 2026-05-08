import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Hash, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

interface Channel {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  tags?: string[];
}

export function ChannelsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    const base = (import.meta.env.BASE_URL || '').replace(/\/$/, '');

    Promise.all([
      fetch(`${base}/data/meta/channels.json`).then((r) => {
        if (!r.ok) throw new Error('Failed to fetch channels');
        return r.json();
      }),
      fetch(`${base}/data/questions/all.json`).then((r) => {
        if (!r.ok) throw new Error('Failed to fetch questions');
        return r.json();
      }),
    ])
      .then(([channelsData, questionsData]) => {
        if (cancelled) return;
        const channelList = Array.isArray(channelsData) ? channelsData : [];

        const questionCounts: Record<string, number> = {};
        if (Array.isArray(questionsData)) {
          for (const q of questionsData) {
            const channelId: string = q.channel;
            if (channelId) {
              questionCounts[channelId] = (questionCounts[channelId] || 0) + 1;
            }
          }
        }

        setChannels(
          channelList.map((ch: Channel) => ({
            ...ch,
            questionCount: questionCounts[ch.id] || 0,
          }))
        );
        setIsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err);
        setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [retryCount]);

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-8 tracking-tight">Channels</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="h-32 rounded-xl bg-[var(--color-bg-elevated)]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-8 tracking-tight">Channels</h1>
        <div className="text-center py-12">
          <p className="text-[var(--color-text-secondary)] mb-4">Unable to load channel data.</p>
          <button
            onClick={() => setRetryCount(r => r + 1)}
            className="mt-2 px-4 py-2 bg-[var(--color-brand)] text-white rounded-lg hover:opacity-90 transition-opacity"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
      <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-8 tracking-tight">Channels</h1>
      
      {channels.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-[var(--color-border-default)] rounded-2xl">
          <Hash className="h-12 w-12 text-[var(--color-text-tertiary)] mx-auto mb-4" aria-hidden="true" />
          <p className="text-[var(--color-text-secondary)] mb-2">No channels available</p>
          <p className="text-sm text-[var(--color-text-tertiary)]">Content is being generated. Check back soon!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channels.map(channel => (
            <Link key={channel.id} href={`/channels/${channel.id}`}>
              <Card className="group bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] hover:border-[var(--color-brand)] transition-colors cursor-pointer overflow-hidden h-full flex flex-col">
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-[var(--color-bg-subtle)] p-2 rounded-md group-hover:bg-[var(--color-brand-subtle)] transition-colors">
                        <Hash className="h-5 w-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors" aria-hidden="true" />
                      </div>
                      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{channel.name}</h2>
                    </div>
                    <ChevronRight className="h-5 w-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors" aria-hidden="true" />
                  </div>
                  
                  <p className="text-sm text-[var(--color-text-secondary)] mb-6 flex-1 line-clamp-2">
                    {channel.description}
                  </p>
                  
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-xs font-mono text-[var(--color-text-tertiary)] bg-[var(--color-bg-subtle)] px-2 py-1 rounded">
                      {channel.questionCount} questions
                    </span>
                    {channel.tags && channel.tags.length > 0 && (
                      <div className="flex gap-1">
                        {channel.tags.slice(0, 2).map(tag => (
                          <span key={tag} className="text-[10px] text-[var(--color-text-tertiary)] uppercase tracking-wider">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}