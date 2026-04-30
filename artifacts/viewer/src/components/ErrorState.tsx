import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({
  onRetry,
  message = "Xatolik yuz berdi",
}: {
  onRetry?: () => void;
  message?: string;
}) {
  return (
    <div
      className="mx-4 my-6 rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-center"
      data-testid="state-error"
    >
      <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-destructive" />
      <p className="text-sm text-foreground/90">{message}</p>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-3 gap-2"
          data-testid="button-retry"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Qayta urinish
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  icon: Icon,
}: {
  title: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center" data-testid="state-empty">
      {Icon ? <Icon className="h-8 w-8 text-muted-foreground/60" /> : null}
      <p className="text-sm font-medium text-foreground/85">{title}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
