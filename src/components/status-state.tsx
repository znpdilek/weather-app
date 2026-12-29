import { AlertTriangle, LoaderCircle } from "lucide-react";

interface StatusStateProps {
  type: "loading" | "error";
  message?: string;
}

export function StatusState({ type, message }: StatusStateProps) {
  if (type === "loading") {
    return (
      <div className="flex w-full max-w-xl items-center justify-center gap-3 rounded-xl border border-border/70 bg-card/80 p-8 text-muted-foreground">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        <span>Hava durumu verisi yükleniyor...</span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex w-full max-w-xl items-center gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-red-100"
    >
      <AlertTriangle className="h-5 w-5" />
      <p>{message ?? "Bir hata oluştu."}</p>
    </div>
  );
}
