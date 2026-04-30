import { Crown } from "lucide-react";

export function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const small = size === "sm";
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full font-semibold text-[#3a2a00] ${
        small ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      }`}
      style={{
        background: "linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)",
        boxShadow: "0 0 12px rgba(255,209,92,0.45)",
      }}
      data-testid="badge-premium"
    >
      <Crown className={small ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2.4} />
      Premium
    </div>
  );
}
