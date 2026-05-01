import { useState } from "react";
import { useLocation } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  useOwnerStudioGetTariff,
  useOwnerStudioRequestTariffUpgrade,
  useOwnerStudioListTariffPayments,
  getOwnerStudioGetTariffQueryKey,
  getOwnerStudioListTariffPaymentsQueryKey,
  getOwnerAuthMeQueryKey,
} from "@workspace/api-client-react";
import type { TariffUpgradeRequestToTariff } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { TARIFFS, TARIFF_BY_ID, fmtUzs, tariffLabel } from "@/lib/tariffs";
import type { Tariff } from "@/lib/tariffs";
import { Check, Copy, Loader2, Lock, Upload, Clock } from "lucide-react";

const HUMO = "9860 1766 0919 4467";

export default function Tariff() {
  const [, setLoc] = useLocation();
  const { owner, loading } = useAuth();
  const tariffQ = useOwnerStudioGetTariff();
  const paymentsQ = useOwnerStudioListTariffPayments();
  const [upgradeTarget, setUpgradeTarget] = useState<Tariff | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#9BA3B7]">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }
  if (!owner) {
    setLoc("/login");
    return null;
  }

  const cur = tariffQ.data?.tariff ?? owner.tariff;
  const expiresAt = tariffQ.data?.expiresAt;
  const pending = tariffQ.data?.pendingTariff;

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-10">
          <div className="text-xs text-[#5A6378] uppercase tracking-wider">
            Tarif
          </div>
          <h1 className="text-3xl font-bold mt-1">Sizning rejangiz</h1>

          <div className="mt-6 glass rounded-2xl p-6 flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="text-xs text-[#9BA3B7] mb-1">Hozirgi tarif</div>
              <div className="text-2xl font-bold flex items-center gap-3">
                <span>{tariffLabel(cur)}</span>
                {expiresAt && (
                  <span className="text-xs font-normal text-[#9BA3B7] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(expiresAt).toLocaleDateString("uz-UZ")} gacha
                  </span>
                )}
              </div>
              {pending && pending !== cur && (
                <div className="text-xs text-[#FFB547] mt-2">
                  {tariffLabel(pending as Tariff)} — tasdiqlash kutilmoqda
                </div>
              )}
            </div>
            <div className="text-sm text-[#9BA3B7]">
              Komissiya:{" "}
              <span className="text-white font-semibold">
                {TARIFF_BY_ID[cur as Tariff]?.commissionPct ?? "-"}%
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TARIFFS.map((t) => {
              const isCurrent = cur === t.id;
              const canUpgrade =
                t.id !== "BEPUL" &&
                t.id !== cur &&
                pending !== t.id;
              return (
                <div
                  key={t.id}
                  className={[
                    "rounded-2xl p-5 border flex flex-col h-full",
                    isCurrent
                      ? "border-[#1FB6E0] bg-[#1FB6E0]/8 glow-cyan-soft"
                      : "border-white/10 glass",
                  ].join(" ")}
                  data-testid={`tariff-card-${t.id}`}
                >
                  <div className="text-sm text-[#9BA3B7]">{t.label}</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-bold">
                      {t.monthlyPriceUzs === 0
                        ? "0"
                        : fmtUzs(t.monthlyPriceUzs)}
                    </span>
                    <span className="text-xs text-[#5A6378]">UZS / oy</span>
                  </div>
                  <div className="text-xs text-[#9BA3B7] mb-4">
                    Komissiya {t.commissionPct}%
                  </div>
                  <ul className="space-y-1.5 text-sm flex-1">
                    {t.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2 text-[#E5E9F4]"
                      >
                        <Check className="w-3.5 h-3.5 text-[#1FB6E0] mt-1 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button
                      className="mt-4 w-full bg-white/5 text-[#9BA3B7]"
                      disabled
                    >
                      Joriy tarif
                    </Button>
                  ) : pending === t.id ? (
                    <Button
                      className="mt-4 w-full bg-[#FFB547]/15 text-[#FFB547]"
                      disabled
                    >
                      Tasdiqlanmoqda
                    </Button>
                  ) : canUpgrade ? (
                    <Button
                      className="mt-4 w-full gradient-cyan text-[#0A0E1A] font-semibold"
                      onClick={() => setUpgradeTarget(t.id)}
                      data-testid={`btn-upgrade-${t.id}`}
                    >
                      Yangilash
                    </Button>
                  ) : (
                    <Button
                      className="mt-4 w-full bg-white/5 text-[#5A6378]"
                      disabled
                    >
                      <Lock className="w-3.5 h-3.5 mr-1" /> Pastroq tarif
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <PaymentsHistory items={paymentsQ.data ?? []} />
        </div>
      </main>
      <Footer />

      <UpgradeDialog
        target={upgradeTarget}
        currentTariff={cur as Tariff}
        onClose={() => setUpgradeTarget(null)}
      />
    </div>
  );
}

function UpgradeDialog({
  target,
  currentTariff,
  onClose,
}: {
  target: Tariff | null;
  currentTariff: Tariff;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const submitM = useOwnerStudioRequestTariffUpgrade();
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = target !== null;
  const spec = target ? TARIFF_BY_ID[target] : null;

  const reset = () => {
    setReceipt(null);
    setError(null);
  };

  const handleClose = () => {
    onClose();
    reset();
  };

  const handleFile = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setError("Rasm hajmi 5 MB dan kichik bo'lishi kerak.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Faqat rasm fayllari qabul qilinadi (JPG/PNG).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setReceipt(String(reader.result));
    reader.onerror = () => setError("Rasmni o'qib bo'lmadi.");
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if (!target || !receipt) return;
    setError(null);
    try {
      await submitM.mutateAsync({
        data: {
          toTariff: target as TariffUpgradeRequestToTariff,
          receiptUrl: receipt,
        },
      });
      await qc.invalidateQueries({
        queryKey: getOwnerStudioGetTariffQueryKey(),
      });
      await qc.invalidateQueries({
        queryKey: getOwnerStudioListTariffPaymentsQueryKey(),
      });
      await qc.invalidateQueries({ queryKey: getOwnerAuthMeQueryKey() });
      toast({
        title: "Yuborildi",
        description: "Tasdiqlash kutilmoqda. Telegram orqali xabar beramiz.",
      });
      handleClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const copy = () => {
    void navigator.clipboard.writeText(HUMO.replace(/\s/g, ""));
    toast({ title: "Karta raqami nusxalandi" });
  };

  if (!spec) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? handleClose() : undefined)}>
      <DialogContent className="bg-[#131829] border-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle>
            {tariffLabel(currentTariff)} → {tariffLabel(target!)}
          </DialogTitle>
          <DialogDescription className="text-[#9BA3B7]">
            Quyidagi HUMO kartaga to'lovni amalga oshiring va chek rasmini
            yuklang. Tasdiqlangach tarifingiz darhol yangilanadi (30 kun).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#FFD15C]/30 bg-[#FFD15C]/8 p-4">
            <div className="text-xs text-[#9BA3B7]">To'lov summasi</div>
            <div className="text-3xl font-bold text-[#FFD15C]">
              {fmtUzs(spec.monthlyPriceUzs)} <span className="text-base">UZS</span>
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-4">
            <div className="text-xs text-[#9BA3B7] mb-1">HUMO karta</div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-lg tracking-wider">{HUMO}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={copy}
                data-testid="btn-copy-card"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <div className="text-xs text-[#5A6378] mt-1">
              Egasi: MovieBuilder rasmiy kartasi
            </div>
          </div>

          <div>
            <Label>Chek rasmi</Label>
            <div className="mt-2">
              {receipt ? (
                <div className="space-y-2">
                  <img
                    src={receipt}
                    alt="receipt"
                    className="max-h-48 mx-auto rounded-lg border border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setReceipt(null)}
                    className="text-xs text-[#FF5470] hover:underline"
                  >
                    Boshqa rasm tanlash
                  </button>
                </div>
              ) : (
                <label
                  className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-white/15 rounded-xl p-6 cursor-pointer hover:border-[#1FB6E0]/50 hover:bg-white/5 transition"
                  data-testid="upload-zone"
                >
                  <Upload className="w-6 h-6 text-[#9BA3B7]" />
                  <div className="text-sm text-[#9BA3B7]">
                    Chek rasmini tanlang (JPG/PNG, &lt; 5 MB)
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                    data-testid="input-receipt"
                  />
                </label>
              )}
            </div>
          </div>

          {error && (
            <div className="text-sm text-[#FF5470] bg-[#FF5470]/10 p-2 rounded">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            className="border-white/15"
            onClick={handleClose}
          >
            Bekor qilish
          </Button>
          <Button
            disabled={!receipt || submitM.isPending}
            onClick={() => void submit()}
            className="gradient-cyan text-[#0A0E1A] font-semibold"
            data-testid="btn-submit-receipt"
          >
            {submitM.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Yuborish"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentsHistory({
  items,
}: {
  items: Array<{
    id: number;
    fromTariff: string;
    toTariff: string;
    amountUzs: number;
    status: string;
    rejectReason?: string | null;
    createdAt: string;
  }>;
}) {
  if (items.length === 0) return null;
  return (
    <div className="mt-10">
      <h2 className="text-lg font-semibold mb-3">To'lovlar tarixi</h2>
      <div className="glass rounded-2xl divide-y divide-white/5">
        {items.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-3 p-4"
            data-testid={`payment-${p.id}`}
          >
            <div>
              <div className="font-medium">
                {tariffLabel(p.fromTariff as Tariff)} →{" "}
                {tariffLabel(p.toTariff as Tariff)}
              </div>
              <div className="text-xs text-[#9BA3B7]">
                {new Date(p.createdAt).toLocaleString("uz-UZ")}
              </div>
              {p.rejectReason && (
                <div className="text-xs text-[#FF5470] mt-1">
                  Sabab: {p.rejectReason}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-semibold">{fmtUzs(p.amountUzs)} UZS</div>
              <StatusBadge status={p.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "Kutilmoqda", cls: "bg-[#FFB547]/15 text-[#FFB547]" },
    approved: { label: "Tasdiqlangan", cls: "bg-[#22D67D]/15 text-[#22D67D]" },
    rejected: { label: "Rad etilgan", cls: "bg-[#FF5470]/15 text-[#FF5470]" },
  };
  const m = map[status] ?? { label: status, cls: "bg-white/10 text-[#9BA3B7]" };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${m.cls}`}>
      {m.label}
    </span>
  );
}
