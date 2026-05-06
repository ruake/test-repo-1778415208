import { useQuery } from '@tanstack/react-query'
import { fetchers } from '../lib/query-client'
import { ChannelCard } from '../components/domain/learning/ChannelCard'

export function ChannelsPage() {
  const { data: channels, isLoading } = useQuery({ queryKey: ['channels'], queryFn: fetchers.channels })

  return (
    <div>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Channels</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Browse all topic channels</p>

      {isLoading && <div style={{ color: 'var(--text-secondary)' }}>Loading…</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {(channels as Array<{ id: string; name: string; description: string; icon: string; questionCount: number }> | undefined)?.map(ch => (
          <ChannelCard key={ch.id} {...ch} />
        ))}
      </div>
    </div>
  )
}
