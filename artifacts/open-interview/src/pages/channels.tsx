import { useListChannels, useGetChannelStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Hash, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export function ChannelsPage() {
  const { data: channels, isLoading } = useListChannels();
  const { data: stats } = useGetChannelStats();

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

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full">
      <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-8 tracking-tight">Channels</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {channels?.map(channel => (
          <Link key={channel.id} href={`/channels/${channel.id}`}>
            <Card className="group bg-[var(--color-bg-elevated)] border-[var(--color-border-default)] hover:border-[var(--color-brand)] transition-colors cursor-pointer overflow-hidden h-full flex flex-col">
              <CardContent className="p-6 flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-[var(--color-bg-subtle)] p-2 rounded-md group-hover:bg-[var(--color-brand-subtle)] transition-colors">
                      <Hash className="h-5 w-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors" />
                    </div>
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{channel.name}</h2>
                  </div>
                  <ChevronRight className="h-5 w-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-brand)] transition-colors" />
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
    </div>
  );
}