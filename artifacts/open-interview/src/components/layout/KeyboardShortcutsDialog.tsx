import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({ open, onOpenChange }: KeyboardShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Global shortcuts available across the app.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 text-sm">
          <div className="mb-2 text-xs font-semibold text-[var(--color-text-tertiary)] uppercase tracking-wider">Navigation</div>
          <div className="flex justify-between"><span>Open search</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">⌘K</kbd></div>
          <div className="flex justify-between"><span>Go to Home</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">g h</kbd></div>
          <div className="flex justify-between"><span>Go to Practice</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">g p</kbd></div>
          <div className="flex justify-between"><span>Go to Learn</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">g l</kbd></div>
          <div className="flex justify-between"><span>Go to CKA Cert</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">g c</kbd></div>
          <div className="flex justify-between"><span>Show shortcuts</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">?</kbd></div>
          <div className="flex justify-between"><span>Close dialog</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">Esc</kbd></div>

          <div className="mt-4 mb-2 text-xs font-semibold text-[var(--color-text-tertiary)] uppercase tracking-wider">During Practice</div>
          <div className="flex justify-between"><span>Reveal answer</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">Space</kbd></div>
          <div className="flex justify-between"><span>Rate: Again</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">1</kbd></div>
          <div className="flex justify-between"><span>Rate: Hard</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">2</kbd></div>
          <div className="flex justify-between"><span>Rate: Good</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">3</kbd></div>
          <div className="flex justify-between"><span>Rate: Easy</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">4</kbd></div>
          <div className="flex justify-between"><span>Next question</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">N</kbd></div>
          <div className="flex justify-between"><span>Toggle bookmark</span><kbd className="font-mono text-xs bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">B</kbd></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
