import { useProgressStore } from "../store/progress.store";

export function filterByInterestedChannels<T extends { channel?: string | null }>(
  items: T[],
  interestedChannels: string[] | null
): T[] {
  if (!interestedChannels || interestedChannels.length === 0) return items;
  return items.filter(item => item.channel ? interestedChannels.includes(item.channel) : true);
}

export function isChannelEnabled(
  channelId: string,
  interestedChannels: string[] | null
): boolean {
  if (!interestedChannels || interestedChannels.length === 0) return true;
  return interestedChannels.includes(channelId);
}

export function useInterestedChannels() {
  const interestedChannels = useProgressStore(s => s.interestedChannels);
  const setInterestedChannels = useProgressStore(s => s.setInterestedChannels);

  const toggleChannel = (channelId: string) => {
    if (!interestedChannels) {
      setInterestedChannels([channelId]);
      return;
    }
    const next = interestedChannels.includes(channelId)
      ? interestedChannels.filter(id => id !== channelId)
      : [...interestedChannels, channelId];
    setInterestedChannels(next.length === 0 ? null : next);
  };

  const isEnabled = (channelId: string) => isChannelEnabled(channelId, interestedChannels);

  const selectAll = () => setInterestedChannels(null);

  return {
    interestedChannels,
    setInterestedChannels,
    toggleChannel,
    isEnabled,
    selectAll,
  };
}
