import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { Hash, FileQuestion, Loader2 } from "lucide-react";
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

const BASE_URL = import.meta.env.BASE_URL || "";

export function SearchCommand() {
  const [, setLocation] = useLocation();
  const { searchOpen, closeSearch } = useUIStore();
  const [query, setQuery] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const filteredChannels = channels.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    c.description.toLowerCase().includes(query.toLowerCase())
  );
  const filteredQuestions = questions.filter(q =>
    q.question.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <CommandDialog open={searchOpen} onOpenChange={closeSearch}>
      <DialogTitle className="sr-only">Search channels and questions</DialogTitle>
      <CommandInput
        placeholder="Type a command or search..."
        value={query}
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

        {!loading && !error && (
          <CommandEmpty className="py-6 text-center text-sm text-[var(--color-text-secondary)]">
            No results found.
          </CommandEmpty>
        )}

        {!loading && !error && filteredChannels.length > 0 && (
          <CommandGroup heading="Channels" className="text-[var(--color-text-tertiary)]">
            {filteredChannels.slice(0, 5).map(channel => (
              <CommandItem
                key={channel.id}
                onSelect={() => {
                  setLocation(`/channels/${channel.id}`);
                  closeSearch();
                }}
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] data-[selected=true]:bg-[var(--color-bg-subtle)] data-[selected=true]:text-[var(--color-text-primary)]"
              >
                <Hash className="h-4 w-4 text-[var(--color-text-tertiary)]" aria-hidden="true" />
                <span>{channel.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!loading && !error && filteredQuestions.length > 0 && (
          <CommandGroup heading="Questions" className="text-[var(--color-text-tertiary)]">
            {filteredQuestions.slice(0, 5).map(question => (
              <CommandItem
                key={question.id}
                onSelect={() => {
                  setLocation(`/practice/${question.id}`);
                  closeSearch();
                }}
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