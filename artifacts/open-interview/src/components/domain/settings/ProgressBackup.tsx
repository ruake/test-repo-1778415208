import { useRef } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgressStore } from "@/store/progress.store";
import { toast } from "@/hooks/use-toast";

export function ProgressBackup() {
  const { exportProgress, importProgress } = useProgressStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportProgress();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oi-progress.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const json = ev.target?.result as string;
      const ok = importProgress(json);
      toast({
        title: ok ? "Progress restored" : "Import failed",
        description: ok ? "Your progress has been imported successfully." : "The file is invalid or corrupted.",
        variant: ok ? "default" : "destructive",
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
        <Download className="w-4 h-4" aria-hidden="true" />
        Export Progress
      </Button>
      <Button variant="outline" size="sm" className="gap-2" onClick={() => fileInputRef.current?.click()}>
        <Upload className="w-4 h-4" aria-hidden="true" />
        Import Progress
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        className="hidden"
        aria-hidden="true"
      />
    </div>
  );
}
