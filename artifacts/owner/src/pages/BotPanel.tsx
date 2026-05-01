import { useEffect, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetBot,
  useUpdateBot,
  useListBotChannels,
  useAddBotChannel,
  useRemoveBotChannel,
  getGetBotQueryKey,
  getListBotChannelsQueryKey,
  getOwnerStudioListBotsQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { fmtUzs } from "@/lib/tariffs";
import {
  ArrowLeft,
  BarChart3,
  Loader2,
  Save,
  Plus,
  Trash2,
  ExternalLink,
} from "lucide-react";

export default function BotPanel() {
  const [, params] = useRoute("/bot/:id");
  const [, setLoc] = useLocation();
  const { owner } = useAuth();
  const botId = Number(params?.id);
  const botQ = useGetBot(botId, {
    query: { queryKey: getGetBotQueryKey(botId), enabled: !!owner && !!botId },
  });

  if (!owner) {
    setLoc("/login");
    return null;
  }
  if (!Number.isFinite(botId)) {
    setLoc("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-sm text-[#9BA3B7] hover:text-[#1FB6E0] mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Oilamga qaytish
          </Link>

          {botQ.isLoading ? (
            <div className="flex items-center gap-2 text-[#9BA3B7]">
              <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
            </div>
          ) : !botQ.data ? (
            <div className="text-[#FF5470]">Bot topilmadi.</div>
          ) : (
            <>
              <div className="flex items-start gap-4 mb-6">
                {botQ.data.logoUrl ? (
                  <img
                    src={botQ.data.logoUrl}
                    alt=""
                    className="w-14 h-14 rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl gradient-cyan flex items-center justify-center font-bold text-[#0A0E1A] text-xl">
                    {botQ.data.botName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold truncate">
                    {botQ.data.botName}
                  </h1>
                  <a
                    href={`https://t.me/${botQ.data.botUsername}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-sm text-[#1FB6E0] hover:underline inline-flex items-center gap-1"
                  >
                    @{botQ.data.botUsername}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <Link href={`/bot/${botId}/stats`}>
                  <Button
                    variant="outline"
                    className="border-white/15"
                    data-testid="btn-open-stats"
                  >
                    <BarChart3 className="w-4 h-4 mr-1" />
                    Statistika
                  </Button>
                </Link>
              </div>

              <Tabs defaultValue="settings" className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-white/5">
                  <TabsTrigger value="settings" data-testid="tab-settings">
                    Sozlamalar
                  </TabsTrigger>
                  <TabsTrigger value="premium" data-testid="tab-premium">
                    Premium narx
                  </TabsTrigger>
                  <TabsTrigger value="channels" data-testid="tab-channels">
                    Majburiy kanallar
                  </TabsTrigger>
                  <TabsTrigger value="content" data-testid="tab-content">
                    Kontent
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="settings" className="mt-6">
                  <SettingsForm botId={botId} bot={botQ.data} />
                </TabsContent>
                <TabsContent value="premium" className="mt-6">
                  <PremiumForm botId={botId} bot={botQ.data} />
                </TabsContent>
                <TabsContent value="channels" className="mt-6">
                  <ChannelsTab botId={botId} />
                </TabsContent>
                <TabsContent value="content" className="mt-6">
                  <ContentTab botUsername={botQ.data.botUsername} />
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function SettingsForm({
  botId,
  bot,
}: {
  botId: number;
  bot: { botName: string; logoUrl?: string | null; slogan?: string | null };
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const updateM = useUpdateBot();
  const [botName, setBotName] = useState(bot.botName);
  const [logoUrl, setLogoUrl] = useState(bot.logoUrl ?? "");
  const [slogan, setSlogan] = useState(bot.slogan ?? "");

  useEffect(() => {
    setBotName(bot.botName);
    setLogoUrl(bot.logoUrl ?? "");
    setSlogan(bot.slogan ?? "");
  }, [bot]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateM.mutateAsync({
        botId,
        data: {
          botName,
          logoUrl: logoUrl.trim() || null,
          slogan: slogan.trim() || null,
        },
      });
      await qc.invalidateQueries({ queryKey: getGetBotQueryKey(botId) });
      await qc.invalidateQueries({
        queryKey: getOwnerStudioListBotsQueryKey(),
      });
      toast({ title: "Saqlandi", description: "Bot ma'lumoti yangilandi." });
    } catch (e) {
      toast({
        title: "Xatolik",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="glass rounded-2xl p-6 space-y-4 max-w-2xl"
    >
      <div>
        <Label htmlFor="bot-name">Bot nomi</Label>
        <Input
          id="bot-name"
          value={botName}
          onChange={(e) => setBotName(e.target.value)}
          required
          maxLength={64}
          className="mt-2"
          data-testid="input-bot-name"
        />
      </div>
      <div>
        <Label htmlFor="bot-slogan">Slogan</Label>
        <Textarea
          id="bot-slogan"
          value={slogan}
          onChange={(e) => setSlogan(e.target.value)}
          maxLength={200}
          rows={2}
          placeholder="Tomoshabin /start bosganda ko'radigan qisqa matn"
          className="mt-2"
          data-testid="input-slogan"
        />
        <div className="text-xs text-[#5A6378] mt-1">
          {slogan.length}/200
        </div>
      </div>
      <div>
        <Label htmlFor="bot-logo">Logo URL</Label>
        <Input
          id="bot-logo"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://..."
          className="mt-2"
          data-testid="input-logo"
        />
      </div>
      <Button
        type="submit"
        disabled={updateM.isPending}
        className="gradient-cyan text-[#0A0E1A] font-semibold"
        data-testid="btn-save-settings"
      >
        {updateM.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <Save className="w-4 h-4 mr-1" /> Saqlash
          </>
        )}
      </Button>
    </form>
  );
}

function PremiumForm({
  botId,
  bot,
}: {
  botId: number;
  bot: { premiumPriceUzs: number };
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const updateM = useUpdateBot();
  const [price, setPrice] = useState(bot.premiumPriceUzs);

  useEffect(() => setPrice(bot.premiumPriceUzs), [bot.premiumPriceUzs]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (price < 5000 || price > 25000) {
      toast({
        title: "Narx oralig'i",
        description: "Premium narxi 5 000 — 25 000 UZS oralig'ida bo'lishi kerak.",
        variant: "destructive",
      });
      return;
    }
    try {
      await updateM.mutateAsync({ botId, data: { premiumPriceUzs: price } });
      await qc.invalidateQueries({ queryKey: getGetBotQueryKey(botId) });
      toast({ title: "Saqlandi", description: "Premium narx yangilandi." });
    } catch (e) {
      toast({
        title: "Xatolik",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="glass rounded-2xl p-6 max-w-md space-y-5"
    >
      <div>
        <div className="text-xs text-[#5A6378] uppercase tracking-wider mb-2">
          Premium narx (oylik, bitta tomoshabin)
        </div>
        <div className="flex items-end gap-2">
          <Input
            type="number"
            min={5000}
            max={25000}
            step={500}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="text-2xl font-bold"
            data-testid="input-premium-price"
          />
          <span className="text-[#9BA3B7] pb-2">UZS</span>
        </div>
        <input
          type="range"
          min={5000}
          max={25000}
          step={500}
          value={Number.isFinite(price) ? price : 5000}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="w-full mt-3 accent-[#1FB6E0]"
          data-testid="slider-premium"
        />
        <div className="flex justify-between text-xs text-[#5A6378] mt-1">
          <span>5 000</span>
          <span>{fmtUzs(price)} UZS</span>
          <span>25 000</span>
        </div>
      </div>
      <div className="text-sm text-[#9BA3B7] bg-white/5 rounded-lg p-3">
        Eslatma: kontent 30 marta tekin ko'rilgach avtomatik premiumga o'tadi.
        Yangi narx faqat yangi obunalarga qo'llanadi.
      </div>
      <Button
        type="submit"
        disabled={updateM.isPending}
        className="gradient-cyan text-[#0A0E1A] font-semibold"
        data-testid="btn-save-premium"
      >
        {updateM.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <Save className="w-4 h-4 mr-1" /> Saqlash
          </>
        )}
      </Button>
    </form>
  );
}

function ChannelsTab({ botId }: { botId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const channelsQ = useListBotChannels(botId);
  const addM = useAddBotChannel();
  const removeM = useRemoveBotChannel();
  const [open, setOpen] = useState(false);
  const [tgId, setTgId] = useState("");
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addM.mutateAsync({
        botId,
        data: {
          telegramChannelId: tgId.trim(),
          channelTitle: title.trim(),
          channelUsername: username.trim() || null,
        },
      });
      await qc.invalidateQueries({
        queryKey: getListBotChannelsQueryKey(botId),
      });
      setOpen(false);
      setTgId("");
      setTitle("");
      setUsername("");
      toast({ title: "Qo'shildi" });
    } catch (e) {
      toast({
        title: "Xatolik",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  const remove = async (channelId: number) => {
    try {
      await removeM.mutateAsync({ botId, channelId });
      await qc.invalidateQueries({
        queryKey: getListBotChannelsQueryKey(botId),
      });
      toast({ title: "O'chirildi" });
    } catch (e) {
      toast({
        title: "Xatolik",
        description: (e as Error).message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="glass rounded-2xl p-6 space-y-4 max-w-2xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="font-semibold">Majburiy kanallar</div>
          <div className="text-xs text-[#9BA3B7]">
            Tomoshabin botga /start bosganda shu kanallarga obuna bo'lishi
            so'raladi.
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="gradient-cyan text-[#0A0E1A] font-semibold"
              data-testid="btn-add-channel"
            >
              <Plus className="w-4 h-4 mr-1" /> Qo'shish
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#131829] border-white/10">
            <DialogHeader>
              <DialogTitle>Kanal qo'shish</DialogTitle>
              <DialogDescription className="text-[#9BA3B7]">
                Bot kanalga admin sifatida qo'shilgan bo'lishi kerak.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void submit(e)} className="space-y-3">
              <div>
                <Label htmlFor="ch-id">Telegram kanal ID</Label>
                <Input
                  id="ch-id"
                  value={tgId}
                  onChange={(e) => setTgId(e.target.value)}
                  placeholder="-1001234567890"
                  required
                  className="mt-2 font-mono"
                  data-testid="input-channel-id"
                />
              </div>
              <div>
                <Label htmlFor="ch-title">Kanal nomi</Label>
                <Input
                  id="ch-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="mt-2"
                  data-testid="input-channel-title"
                />
              </div>
              <div>
                <Label htmlFor="ch-username">Username (ixtiyoriy)</Label>
                <Input
                  id="ch-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="my_channel"
                  className="mt-2"
                  data-testid="input-channel-username"
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  className="border-white/15"
                  onClick={() => setOpen(false)}
                >
                  Bekor qilish
                </Button>
                <Button
                  type="submit"
                  disabled={addM.isPending}
                  className="gradient-cyan text-[#0A0E1A] font-semibold"
                  data-testid="btn-submit-channel"
                >
                  {addM.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Qo'shish"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {channelsQ.isLoading ? (
        <div className="text-sm text-[#9BA3B7]">Yuklanmoqda...</div>
      ) : channelsQ.data && channelsQ.data.length > 0 ? (
        <ul className="divide-y divide-white/5">
          {channelsQ.data.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-3 py-3"
              data-testid={`channel-${c.id}`}
            >
              <div className="min-w-0">
                <div className="font-medium truncate">{c.channelTitle}</div>
                <div className="text-xs text-[#9BA3B7] font-mono truncate">
                  {c.telegramChannelId}
                  {c.channelUsername ? ` · @${c.channelUsername}` : ""}
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void remove(c.id)}
                disabled={removeM.isPending}
                className="text-[#FF5470] hover:text-[#FF5470] hover:bg-[#FF5470]/10"
                data-testid={`btn-remove-channel-${c.id}`}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-sm text-[#9BA3B7] py-6 text-center">
          Hali kanallar qo'shilmagan.
        </div>
      )}
    </div>
  );
}

function ContentTab({ botUsername }: { botUsername: string }) {
  return (
    <div className="glass rounded-2xl p-8 text-center max-w-2xl">
      <div className="w-14 h-14 rounded-2xl gradient-cyan mx-auto mb-3 flex items-center justify-center text-[#0A0E1A] font-bold">
        ▶
      </div>
      <div className="font-semibold mb-1">Kontent yuklash</div>
      <p className="text-sm text-[#9BA3B7] mb-4 max-w-md mx-auto">
        Hozircha kino va seriallar to'g'ridan-to'g'ri Telegram bot ichidan
        yuklanadi. Botga kiring va admin paneldan TMDB orqali qidirib qo'shing.
      </p>
      <a
        href={`https://t.me/${botUsername}`}
        target="_blank"
        rel="noreferrer noopener"
      >
        <Button className="gradient-cyan text-[#0A0E1A] font-semibold">
          @{botUsername} botini ochish
          <ExternalLink className="w-4 h-4 ml-1" />
        </Button>
      </a>
    </div>
  );
}
