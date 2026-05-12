import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { Hash, FileQuestion, Loader2, Clock } from "lucide-react";
import { useUIStore } from "../../store/ui.store";

interface Channel {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  tags?: string[];
}

interface Question {
  id: string;
  question: string;
  channel: string;
  difficulty: string;
  tags: string[];
}

interface RecentSearch {
  query: string;
  timestamp: number;
}

const BASE_URL = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
const RECENT_SEARCHES_KEY = "open-interview-recent-searches";
const MAX_RECENT_SEARCHES = 5;

function fuzzyScore(text: string, query: string): number {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();

  if (!queryLower) return 0;

  if (textLower === queryLower) return 100;
  if (textLower.startsWith(queryLower)) return 80;

  const index = textLower.indexOf(queryLower);
  if (index !== -1) return 60 - index;

  let score = 0;
  let textIdx = 0;
  for (let i = 0; i < queryLower.length; i++) {
    const char = queryLower[i];
    if (char === undefined) return -1;
    const charIdx = textLower.indexOf(char, textIdx);
    if (charIdx === -1) return -1;
    score += charIdx === textIdx ? 2 : 1;
    textIdx = charIdx + 1;
  }
  return score;
}

function isValidRecentSearch(item: unknown): item is RecentSearch {
  return typeof item === "object" && item !== null && typeof (item as RecentSearch).query === "string" && typeof (item as RecentSearch).timestamp === "number";
}

function loadRecentSearches(): RecentSearch[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecentSearch);
  } catch {
    return [];
  }
}

function saveRecentSearches(searches: RecentSearch[]) {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
  } catch { /* ignore */ }
}

export function SearchCommand() {
  const [, setLocation] = useLocation();
  const { searchOpen, closeSearch } = useUIStore();
  const [query, setQuery] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);

  useEffect(() => {
    if (searchOpen) {
      setRecentSearches(loadRecentSearches());
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;

    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`${BASE_URL}/data/meta/channels.json`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load channels: ${r.status}`);
        return r.json();
      }),
      fetch(`${BASE_URL}/data/questions/all.json`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load questions: ${r.status}`);
        return r.json();
      }),
    ]).then(([channelsData, questionsData]) => {
      setChannels(Array.isArray(channelsData) ? channelsData : []);
      setQuestions(Array.isArray(questionsData) ? questionsData : []);
      setLoading(false);
    }).catch((err) => {
      console.error('[SearchCommand] Failed to load search data:', err);
      setError('Failed to load search data. Please try again.');
      setChannels([]);
      setQuestions([]);
      setLoading(false);
    });
  }, [searchOpen]);

  const addToRecentSearches = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.query !== searchQuery);
      const updated = [{ query: searchQuery, timestamp: Date.now() }, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      saveRecentSearches(updated);
      return updated;
    });
  }, []);

  const filteredChannels = query
    ? channels
        .map(c => ({
          channel: c,
          score: Math.max(fuzzyScore(c.name, query), fuzzyScore(c.description, query)),
        }))
        .filter(({ score }) => score >= 0)
        .sort((a, b) => b.score - a.score)
        .map(({ channel }) => channel)
    : [];

  const filteredQuestions = query
    ? questions
        .map(q => ({
          question: q,
          score: fuzzyScore(q.question, query),
        }))
        .filter(({ score }) => score >= 0)
        .sort((a, b) => b.score - a.score)
        .map(({ question }) => question)
    : [];

  const handleSelect = useCallback((path: string, searchQuery?: string) => {
    if (searchQuery) addToRecentSearches(searchQuery);
    setLocation(path);
    closeSearch();
  }, [addToRecentSearches, setLocation, closeSearch]);

  return (
    <CommandDialog open={searchOpen} onOpenChange={closeSearch} shouldFilter={false}>
      <DialogTitle className="sr-only">Search channels and questions</DialogTitle>
      <CommandInput
        placeholder="Type a command or search..."
        onValueChange={setQuery}
        className="text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)]"
      />
      <CommandList className="bg-[var(--color-bg-elevated)] border-t border-[var(--color-border-default)]">
        {loading && (
          <div className="py-6 text-center text-sm text-[var(--color-text-secondary)] flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading...
          </div>
        )}

        {error && (
          <div className="py-6 text-center text-sm text-red-500">
            {error}
          </div>
        )}

        {!loading && !error && query === "" && recentSearches.length > 0 && (
          <CommandGroup heading="Recent Searches" className="text-[var(--color-text-tertiary)]">
            {recentSearches.map((item) => (
              <CommandItem
                key={item.query}
                onSelect={() => setQuery(item.query)}
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] data-[selected=true]:bg-[var(--color-bg-subtle)] data-[selected=true]:text-[var(--color-text-primary)]"
              >
                <Clock className="h-4 w-4 text-[var(--color-text-tertiary)]" aria-hidden="true" />
                <span>{item.query}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!loading && !error && query !== "" && filteredChannels.length === 0 && filteredQuestions.length === 0 && (
          <div className="py-6 text-center text-sm text-[var(--color-text-secondary)]">
            No results found.
          </div>
        )}

        {!loading && !error && filteredChannels.length > 0 && (
          <CommandGroup heading={`Channels (${filteredChannels.length})`} className="text-[var(--color-text-tertiary)]">
            {filteredChannels.slice(0, 5).map(channel => (
              <CommandItem
                key={channel.id}
                onSelect={() => handleSelect(`/channels/${channel.id}`, channel.name)}
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] data-[selected=true]:bg-[var(--color-bg-subtle)] data-[selected=true]:text-[var(--color-text-primary)]"
              >
                <Hash className="h-4 w-4 text-[var(--color-text-tertiary)]" aria-hidden="true" />
                <span>{channel.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!loading && !error && filteredQuestions.length > 0 && (
          <CommandGroup heading={`Questions (${filteredQuestions.length})`} className="text-[var(--color-text-tertiary)]">
            {filteredQuestions.slice(0, 5).map(question => (
              <CommandItem
                key={question.id}
                onSelect={() => handleSelect(`/practice/${question.id}`, question.question)}
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] data-[selected=true]:bg-[var(--color-bg-subtle)] data-[selected=true]:text-[var(--color-text-primary)]"
              >
                <FileQuestion className="h-4 w-4 text-[var(--color-text-tertiary)]" aria-hidden="true" />
                <span className="truncate">{question.question}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}