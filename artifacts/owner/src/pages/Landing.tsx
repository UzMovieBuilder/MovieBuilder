import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Topbar } from "@/components/Topbar";
import { Footer } from "@/components/Footer";
import { TARIFFS, fmtUzs } from "@/lib/tariffs";
import { Bot, BarChart3, Wallet, Sparkles, Check, ArrowRight } from "lucide-react";

const STEPS = [
  {
    icon: Bot,
    title: "Bot yarating",
    text:
      "@BotFather'dan tokenni oling va Studio'da bir bosishda biriktiring. 60 soniya kifoya.",
  },
  {
    icon: Sparkles,
    title: "Kontent yuklang",
    text:
      "TMDB orqali kino va seriallarni qidiring, video file_id va kanallarni biriktiring.",
  },
  {
    icon: Wallet,
    title: "Daromad oling",
    text:
      "Premium ko'rishlar haq evaziga avtomatik HUMO kartangizga to'lanadi.",
  },
];

const FAQ = [
  {
    q: "Premium nima va u qachon ishlaydi?",
    a:
      "Har bir film/serial 30 marta tekin ko'rilgach avtomatik premiumga o'tadi. Yangi tomoshabin ko'rish uchun siz belgilagan narxda obuna bo'ladi.",
  },
  {
    q: "Bot uchun nima kerak?",
    a:
      "Faqat @BotFather tokeni va kontent saqlanadigan shaxsiy Telegram kanal kerak. Hosting, server yoki dasturchi shart emas.",
  },
  {
    q: "Komissiya qancha?",
    a:
      "BEPUL — 20%, CORE — 15%, PLUS — 10%, BUSINESS — 7%. Yiliga to'laganlarda 5%. Qolgani sizniki.",
  },
  {
    q: "Pul qaysi karta orqali keladi?",
    a:
      "HUMO yoki UzCard. Sozlamalardan kartangizni biriktirasiz, har oyning 1 va 15-sanasida hisobot va to'lov amalga oshiriladi.",
  },
  {
    q: "Tomoshabinlar mening botimni qanday topadi?",
    a:
      "Botingiz alohida brand: nomi, logosi, sloganini o'zingiz tanlaysiz. Reklama va do'stlarga ulashish — sizning xohishingiz.",
  },
  {
    q: "Hisobni o'chirsam ma'lumotlar nima bo'ladi?",
    a:
      "Tomoshabinlarga zarar bermaslik uchun bot 30 kun «yumshoq o'chirish»da bo'ladi. Shu vaqt ichida qaytishingiz mumkin.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-40 blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at 20% 0%, rgba(31,182,224,.4), transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(168,85,247,.25), transparent 60%)",
          }}
        />
        <div className="max-w-6xl mx-auto px-4 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#1FB6E0]/30 bg-[#1FB6E0]/10 text-xs text-[#1FB6E0] mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            BUSINESS — 5 kun bepul sinov
          </div>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05]">
            HAR KIM
            <br />
            <span className="bg-gradient-to-r from-[#1FB6E0] via-[#3DCFEC] to-[#A855F7] bg-clip-text text-transparent">
              KINOTEATR EGASI
            </span>
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-lg text-[#9BA3B7]">
            MovieBuilder bilan o'zingizning Telegram kinoteatringizni 5 daqiqada
            ishga tushiring. Kontent, premium, statistika va to'lovlar — hammasi
            bitta panelda.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/login">
              <Button
                size="lg"
                className="gradient-cyan text-[#0A0E1A] font-bold px-8 glow-cyan"
                data-testid="cta-hero-login"
              >
                Telegram orqali kirish
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <a href="#tarif">
              <Button
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5"
              >
                Tariflarni ko'rish
              </Button>
            </a>
          </div>
          <p className="mt-4 text-xs text-[#5A6378]">
            Karta yoki parol kerak emas. Telegram orqali bir bosishda kirasiz.
          </p>
        </div>
      </section>

      {/* Steps */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12">
          Qanday ishlaydi
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((s, i) => (
            <div
              key={s.title}
              className="glass rounded-2xl p-6 hover-elevate transition"
              data-testid={`step-${i}`}
            >
              <div className="w-11 h-11 rounded-xl gradient-cyan flex items-center justify-center mb-4 glow-cyan-soft">
                <s.icon className="w-5 h-5 text-[#0A0E1A]" />
              </div>
              <div className="text-xs text-[#5A6378] mb-1">
                {String(i + 1).padStart(2, "0")}
              </div>
              <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
              <p className="text-sm text-[#9BA3B7]">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tariffs */}
      <section id="tarif" className="max-w-6xl mx-auto px-4 py-16 scroll-mt-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-3">
          O'zingizga mos tarif
        </h2>
        <p className="text-center text-[#9BA3B7] mb-10">
          Kichikdan boshlab, o'sib borishingiz mumkin. Istalgan vaqtda yangilang.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TARIFFS.map((t) => {
            const isPlus = t.id === "PLUS";
            const isBusiness = t.id === "BUSINESS";
            return (
              <div
                key={t.id}
                className={[
                  "rounded-2xl p-6 border flex flex-col h-full",
                  isPlus
                    ? "border-[#1FB6E0] bg-[#1FB6E0]/5 glow-cyan-soft"
                    : isBusiness
                      ? "border-[#FFD15C]/40 bg-gradient-to-b from-[#FFD15C]/8 to-transparent"
                      : "border-white/10 glass",
                ].join(" ")}
                data-testid={`tariff-${t.id}`}
              >
                {t.highlight ? (
                  <div
                    className={[
                      "self-start text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full mb-3",
                      isBusiness
                        ? "bg-[#FFD15C]/20 text-[#FFD15C]"
                        : "bg-[#1FB6E0]/20 text-[#1FB6E0]",
                    ].join(" ")}
                  >
                    {t.highlight}
                  </div>
                ) : (
                  <div className="h-[22px] mb-3" />
                )}
                <div className="text-sm text-[#9BA3B7]">{t.label}</div>
                <div className="mt-2 mb-1 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">
                    {t.monthlyPriceUzs === 0 ? "0" : fmtUzs(t.monthlyPriceUzs)}
                  </span>
                  <span className="text-sm text-[#5A6378]">UZS / oy</span>
                </div>
                <div className="text-xs text-[#9BA3B7] mb-5">
                  Komissiya {t.commissionPct}%
                </div>
                <ul className="space-y-2 text-sm flex-1">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#1FB6E0] mt-0.5 shrink-0" />
                      <span className="text-[#E5E9F4]">{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="mt-6 block">
                  <Button
                    className={
                      isPlus
                        ? "w-full gradient-cyan text-[#0A0E1A] font-semibold"
                        : isBusiness
                          ? "w-full gradient-gold text-[#0A0E1A] font-semibold"
                          : "w-full bg-white/10 hover:bg-white/15 text-white"
                    }
                  >
                    {t.id === "BEPUL" ? "Bepul boshlash" : "Tanlash"}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Stats / value strip */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="glass rounded-2xl p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { v: "5 daq", l: "Bot ishga tushadi" },
            { v: "30 ko'rish", l: "Premium aktivlashadi" },
            { v: "1 va 15", l: "To'lov sanalari" },
            { v: "0 so'm", l: "Hosting xarajati" },
          ].map((s) => (
            <div key={s.l}>
              <div className="text-2xl sm:text-3xl font-bold text-[#1FB6E0]">
                {s.v}
              </div>
              <div className="text-xs text-[#9BA3B7] mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 py-16">
        <div className="flex items-center gap-2 justify-center mb-8">
          <BarChart3 className="w-5 h-5 text-[#1FB6E0]" />
          <h2 className="text-3xl sm:text-4xl font-bold text-center">
            Tez-tez beriladigan savollar
          </h2>
        </div>
        <Accordion type="single" collapsible className="w-full">
          {FAQ.map((f, i) => (
            <AccordionItem
              value={`q-${i}`}
              key={i}
              className="border-white/5"
              data-testid={`faq-${i}`}
            >
              <AccordionTrigger className="text-left hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-[#9BA3B7]">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 pb-20">
        <div className="rounded-3xl p-10 text-center gradient-banner">
          <h3 className="text-3xl font-bold mb-3 text-white">
            Bugun o'z kinoteatringizni oching
          </h3>
          <p className="text-white/80 mb-6">
            Bir necha bosishda. Telegram'dan tashqari hech narsa kerak emas.
          </p>
          <Link href="/login">
            <Button
              size="lg"
              className="bg-white text-[#0A0E1A] font-bold px-8 hover:bg-white/90"
              data-testid="cta-bottom-login"
            >
              Telegram orqali kirish
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
