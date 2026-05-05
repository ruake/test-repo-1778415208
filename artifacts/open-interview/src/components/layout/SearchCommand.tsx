import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { Search, Hash, FileQuestion } from "lucide-react";
import { useUIStore } from "../../store/ui.store";
import { useListChannels, useListQuestions } from "@workspace/api-client-react";
import { getListChannelsQueryKey, getListQuestionsQueryKey } from "@workspace/api-client-react";

export function SearchCommand() {
  const [, setLocation] = useLocation();
  const { searchOpen, closeSearch } = useUIStore();
  const [query, setQuery] = useState("");

  const { data: channels } = useListChannels({ query: { enabled: searchOpen, queryKey: getListChannelsQueryKey() } });
  const { data: questionsRes } = useListQuestions({ limit: 10 }, { query: { enabled: searchOpen, queryKey: getListQuestionsQueryKey({ limit: 10 }) } });

  const filteredChannels = channels?.filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.description.toLowerCase().includes(query.toLowerCase()));
  const filteredQuestions = questionsRes?.items?.filter(q => q.question.toLowerCase().includes(query.toLowerCase()));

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
        <CommandEmpty className="py-6 text-center text-sm text-[var(--color-text-secondary)]">No results found.</CommandEmpty>
        
        {filteredChannels && filteredChannels.length > 0 && (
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
                <Hash className="h-4 w-4 text-[var(--color-text-tertiary)]" />
                <span>{channel.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredQuestions && filteredQuestions.length > 0 && (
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
                <FileQuestion className="h-4 w-4 text-[var(--color-text-tertiary)]" />
                <span className="truncate">{question.question}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}