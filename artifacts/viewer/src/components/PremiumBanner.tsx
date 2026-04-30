import { Crown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { closeWebApp, hapticImpact } from "@/lib/telegram";

export function PremiumBanner({ priceUzs }: { priceUzs?: number }) {
  const { toast } = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        hapticImpact("medium");
        toast({
          title: "Botda /premium buyrug'ini bosing",
          description: "Premium olish uchun botga qayting.",
        });
        setTimeout(() => closeWebApp(), 1500);
      }}
      className="relative w-full overflow-hidden rounded-2xl p-4 text-left shadow-[0_10px_30px_rgba(31,182,224,0.25)]"
      style={{
        background:
          "linear-gradient(120deg, #0E8FB8, #1FB6E0, #A855F7, #1FB6E0)",
        backgroundSize: "300% 300%",
        animation: "gradient-shift 8s ease infinite",
      }}
      data-testid="banner-premium"
    >
      <div className="relative flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur">
          <Crown className="h-6 w-6 text-[#FFD15C]" strokeWidth={2.2} />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-white">
            Premium oling — cheksiz tomosha
          </h3>
          <p className="mt-0.5 text-xs text-white/85">
            Cheklovsiz sevimlilar va premium kontent
          </p>
        </div>
        <span
          className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0A0E1A]"
          data-testid="text-premium-cta"
        >
          {priceUzs ? `${priceUzs.toLocaleString("uz-UZ")} so'm` : "Premium"}
        </span>
      </div>
    </button>
  );
}
