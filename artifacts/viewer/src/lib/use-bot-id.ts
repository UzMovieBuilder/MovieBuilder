import { useParams } from "wouter";

export function useBotId(): number {
  const params = useParams<{ botId?: string }>();
  const n = Number(params.botId);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
