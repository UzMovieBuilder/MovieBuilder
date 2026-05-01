import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  useOwnerStudioGetPayoutCard,
  useOwnerStudioSetPayoutCard,
  useOwnerStudioListPayouts,
  useOwnerStudioGetTrustedPerson,
  useOwnerStudioSetTrustedPerson,
  useOwnerStudioSetPayoutHidden,
  useOwnerStudioDeleteAccount,
  getOwnerStudioGetPayoutCardQueryKey,
  getOwnerStudioGetTrustedPersonQueryKey,
  getOwnerAuthMeQueryKey,
} from "@workspace/api-client-react";
import type { SetPayoutCardRequestCardNetwork } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { fmtUzs } from "@/lib/tariffs";
import {
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Save,
  Trash2,
  UserCheck,
} from "lucide-react";

export default function Settings() {
  const [, setLoc] = useLocation();
  const { owner, loading, refresh } = useAuth();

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

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
          <div>
            <div className="text-xs text-[#5A6378] uppercase tracking-wider">
              Sozlamalar
            </div>
            <h1 className="text-3xl font-bold mt-1">Mening hisobim</h1>
          </div>

          <ProfileSection />
          <PayoutCardSection />
          <PayoutVisibilitySection onChanged={refresh} />
          <TrustedPersonSection />
          <PayoutsHistory />
          <DangerZone />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-[#1FB6E0]/15 text-[#1FB6E0] flex items-center justify-center">
          {icon}
        </div>
        <h2 className="font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function ProfileSection() {
  const { owner } = useAuth();
  if (!owner) return null;
  const display = owner.username
    ? `@${owner.username}`
    : `${owner.firstName ?? ""} ${owner.lastName ?? ""}`.trim() ||
      `Owner #${owner.id}`;
  return (
    <Section icon={<UserCheck className="w-4 h-4" />} title="Profil">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-xs text-[#9BA3B7] mb-1">Telegram</div>
          <div className="font-medium">{display}</div>
        </div>
        <div>
          <div className="text-xs text-[#9BA3B7] mb-1">Telegram ID</div>
          <div className="font-mono text-xs">{owner.telegramId}</div>
        </div>
      </div>
      <div className="mt-3 text-xs text-[#5A6378]">
        Profilingiz Telegram orqali tasdiqlangan. O'zgartirish uchun yangi
        akkaunt bilan kirishingiz kerak.
      </div>
    </Section>
  );
}

function PayoutCardSection() {
  const cardQ = useOwnerStudioGetPayoutCard();
  const setM = useOwnerStudioSetPayoutCard();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [cardNetwork, setCardNetwork] =
    useState<SetPayoutCardRequestCardNetwork>("HUMO");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cardQ.data?.holderName) setHolderName(cardQ.data.holderName);
    if (cardQ.data?.cardNetwork) setCardNetwork(cardQ.data.cardNetwork);
  }, [cardQ.data]);

  const submit = async () => {
    setError(null);
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length !== 16) {
      setError("Karta raqami 16 raqamdan iborat bo'lishi kerak.");
      return;
    }
    if (!holderName.trim()) {
      setError("Egasining ism-familiyasini kiriting.");
      return;
    }
    try {
      await setM.mutateAsync({
        data: { cardNumber: digits, holderName: holderName.trim(), cardNetwork },
      });
      await qc.invalidateQueries({
        queryKey: getOwnerStudioGetPayoutCardQueryKey(),
      });
      setCardNumber("");
      toast({ title: "Karta saqlandi" });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Section icon={<CreditCard className="w-4 h-4" />} title="To'lov kartasi">
      <p className="text-sm text-[#9BA3B7] mb-4">
        Daromadingizni qabul qilish uchun karta. Faqat HUMO yoki UzCard
        qo'llab-quvvatlanadi.
      </p>
      {cardQ.data?.cardLast4 && (
        <div className="rounded-lg bg-white/5 p-3 mb-4 text-sm">
          Joriy karta:{" "}
          <span className="font-mono font-semibold">
            **** **** **** {cardQ.data.cardLast4}
          </span>{" "}
          <span className="text-[#9BA3B7]">
            ({cardQ.data.cardNetwork} • {cardQ.data.holderName})
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>Karta turi</Label>
          <div className="flex gap-2 mt-2">
            {(["HUMO", "UZCARD"] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCardNetwork(n)}
                className={[
                  "px-3 py-1.5 rounded-md text-sm border transition",
                  cardNetwork === n
                    ? "bg-[#1FB6E0]/15 border-[#1FB6E0] text-[#1FB6E0]"
                    : "border-white/10 text-[#9BA3B7] hover:border-white/20",
                ].join(" ")}
                data-testid={`card-network-${n}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label htmlFor="holderName">Egasi (lotin yozuvida)</Label>
          <Input
            id="holderName"
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
            placeholder="ALISHER NAVOIY"
            className="mt-2 bg-white/5 border-white/10 uppercase"
            data-testid="input-holder"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="cardNumber">Karta raqami (16 raqam)</Label>
          <Input
            id="cardNumber"
            inputMode="numeric"
            value={cardNumber}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d ]/g, "");
              setCardNumber(v);
            }}
            placeholder="9860 0000 0000 0000"
            className="mt-2 bg-white/5 border-white/10 font-mono tracking-wider"
            maxLength={19}
            data-testid="input-card-number"
          />
        </div>
      </div>

      {error && (
        <div className="mt-3 text-sm text-[#FF5470]">{error}</div>
      )}

      <div className="mt-4 flex justify-end">
        <Button
          onClick={() => void submit()}
          disabled={setM.isPending}
          className="gradient-cyan text-[#0A0E1A] font-semibold"
          data-testid="btn-save-card"
        >
          {setM.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Save className="w-4 h-4 mr-1" /> Saqlash
            </>
          )}
        </Button>
      </div>
    </Section>
  );
}

function PayoutVisibilitySection({ onChanged }: { onChanged: () => void }) {
  const { owner } = useAuth();
  const setM = useOwnerStudioSetPayoutHidden();
  const qc = useQueryClient();
  const { toast } = useToast();
  if (!owner) return null;
  const hidden = owner.payoutHidden ?? false;

  const toggle = async () => {
    try {
      await setM.mutateAsync({ data: { payoutHidden: !hidden } });
      await qc.invalidateQueries({ queryKey: getOwnerAuthMeQueryKey() });
      onChanged();
      toast({
        title: !hidden ? "Yashirildi" : "Ko'rinmoqda",
        description: !hidden
          ? "To'lov xabarlari endi yashirin."
          : "To'lov xabarlari ko'rinadi.",
      });
    } catch (e) {
      toast({ title: "Xato", description: (e as Error).message });
    }
  };

  return (
    <Section
      icon={hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      title="To'lov xabarlarini yashirish"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#9BA3B7]">
          Tomoshabin botingizdan premium sotib olganda Telegram'ga keluvchi
          xabarlarni yashirish.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={hidden}
          onClick={() => void toggle()}
          disabled={setM.isPending}
          data-testid="toggle-payout-hidden"
          className={[
            "relative w-12 h-6 rounded-full transition shrink-0",
            hidden ? "bg-[#1FB6E0]" : "bg-white/15",
          ].join(" ")}
        >
          <span
            className={[
              "absolute top-0.5 w-5 h-5 rounded-full bg-white transition",
              hidden ? "left-6" : "left-0.5",
            ].join(" ")}
          />
        </button>
      </div>
    </Section>
  );
}

function TrustedPersonSection() {
  const trustQ = useOwnerStudioGetTrustedPerson();
  const setM = useOwnerStudioSetTrustedPerson();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [telegramId, setTelegramId] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trustQ.data?.telegramId) setTelegramId(trustQ.data.telegramId);
    if (trustQ.data?.username) setUsername(trustQ.data.username);
  }, [trustQ.data]);

  const submit = async () => {
    setError(null);
    if (!/^\d+$/.test(telegramId.trim())) {
      setError("Telegram ID — faqat raqam.");
      return;
    }
    try {
      await setM.mutateAsync({
        data: {
          telegramId: telegramId.trim(),
          username: username.trim() || null,
        },
      });
      await qc.invalidateQueries({
        queryKey: getOwnerStudioGetTrustedPersonQueryKey(),
      });
      toast({ title: "Ishonchli vakil saqlandi" });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Section icon={<UserCheck className="w-4 h2" />} title="Ishonchli vakil">
      <p className="text-sm text-[#9BA3B7] mb-4">
        Sizga biror narsa bo'lsa, akkauntingizni tiklash huquqini beradigan
        ishonchli odam.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="trustId">Telegram ID</Label>
          <Input
            id="trustId"
            inputMode="numeric"
            value={telegramId}
            onChange={(e) =>
              setTelegramId(e.target.value.replace(/\D/g, ""))
            }
            placeholder="123456789"
            className="mt-2 bg-white/5 border-white/10 font-mono"
            data-testid="input-trust-id"
          />
        </div>
        <div>
          <Label htmlFor="trustUser">Username (ixtiyoriy)</Label>
          <Input
            id="trustUser"
            value={username}
            onChange={(e) =>
              setUsername(e.target.value.replace(/^@/, ""))
            }
            placeholder="username"
            className="mt-2 bg-white/5 border-white/10"
            data-testid="input-trust-user"
          />
        </div>
      </div>
      {error && <div className="mt-3 text-sm text-[#FF5470]">{error}</div>}
      <div className="mt-4 flex justify-end">
        <Button
          onClick={() => void submit()}
          disabled={setM.isPending}
          className="gradient-cyan text-[#0A0E1A] font-semibold"
          data-testid="btn-save-trust"
        >
          {setM.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Save className="w-4 h-4 mr-1" /> Saqlash
            </>
          )}
        </Button>
      </div>
    </Section>
  );
}

function PayoutsHistory() {
  const payoutsQ = useOwnerStudioListPayouts();
  const items = payoutsQ.data ?? [];
  if (items.length === 0) return null;
  return (
    <Section icon={<CreditCard className="w-4 h-4" />} title="To'lovlar tarixi">
      <div className="divide-y divide-white/5 -mx-2">
        {items.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between px-2 py-3"
            data-testid={`payout-${p.id}`}
          >
            <div>
              <div className="text-sm font-medium">
                {new Date(p.periodStart).toLocaleDateString("uz-UZ")} —{" "}
                {new Date(p.periodEnd).toLocaleDateString("uz-UZ")}
              </div>
              <div className="text-xs text-[#9BA3B7]">
                Komissiya {p.commissionPct}% ({fmtUzs(p.commissionUzs)} UZS)
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-[#22D67D]">
                {fmtUzs(p.netUzs)} UZS
              </div>
              <div className="text-[10px] text-[#9BA3B7]">
                {p.status === "paid"
                  ? "To'langan"
                  : p.status === "failed"
                    ? "Xatolik"
                    : "Kutilmoqda"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function DangerZone() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [, setLoc] = useLocation();
  const delM = useOwnerStudioDeleteAccount();
  const { refresh } = useAuth();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (confirm !== "O'CHIRISH") {
      setError("Tasdiqlash uchun O'CHIRISH so'zini kiriting.");
      return;
    }
    try {
      await delM.mutateAsync({ data: { confirm } });
      toast({ title: "Hisob o'chirildi" });
      await refresh();
      setLoc("/");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="rounded-2xl border border-[#FF5470]/30 bg-[#FF5470]/5 p-6">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-[#FF5470]/15 text-[#FF5470] flex items-center justify-center">
          <Trash2 className="w-4 h-4" />
        </div>
        <h2 className="font-semibold text-[#FF5470]">Xavfli hudud</h2>
      </div>
      <p className="text-sm text-[#9BA3B7] mb-4">
        Hisobingizni o'chirish — barcha botlar, kontent, statistika va
        to'lovlar tarixi yo'qoladi. Bu amalni qaytarib bo'lmaydi.
      </p>
      <Button
        variant="outline"
        className="border-[#FF5470]/40 text-[#FF5470] hover:bg-[#FF5470]/10"
        onClick={() => setOpen(true)}
        data-testid="btn-open-delete"
      >
        <Trash2 className="w-4 h-4 mr-1" /> Hisobni o'chirish
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#131829] border-white/10 max-w-md">
          <DialogHeader>
            <DialogTitle>Hisobni o'chirishni tasdiqlang</DialogTitle>
            <DialogDescription className="text-[#9BA3B7]">
              Tasdiqlash uchun pastga{" "}
              <span className="font-mono font-bold text-[#FF5470]">
                O'CHIRISH
              </span>{" "}
              so'zini kiriting.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="O'CHIRISH"
            className="bg-white/5 border-white/10"
            data-testid="input-delete-confirm"
          />
          {error && <div className="text-sm text-[#FF5470]">{error}</div>}
          <DialogFooter>
            <Button
              variant="outline"
              className="border-white/15"
              onClick={() => setOpen(false)}
            >
              Bekor qilish
            </Button>
            <Button
              onClick={() => void submit()}
              disabled={delM.isPending}
              className="bg-[#FF5470] hover:bg-[#ff3b59] text-white"
              data-testid="btn-confirm-delete"
            >
              {delM.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "O'chirish"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
