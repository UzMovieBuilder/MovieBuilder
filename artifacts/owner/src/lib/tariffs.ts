export type Tariff = "BEPUL" | "CORE" | "PLUS" | "BUSINESS";

export type TariffSpec = {
  id: Tariff;
  label: string;
  monthlyPriceUzs: number;
  maxBots: number | "unlimited";
  commissionPct: number;
  features: string[];
  highlight?: string;
};

export const TARIFFS: TariffSpec[] = [
  {
    id: "BEPUL",
    label: "BEPUL",
    monthlyPriceUzs: 0,
    maxBots: 1,
    commissionPct: 20,
    features: [
      "1 bot",
      "Asosiy statistika",
      "Premium gating (≥30 ko'rish)",
      "Komissiya 20%",
    ],
  },
  {
    id: "CORE",
    label: "CORE",
    monthlyPriceUzs: 17_450,
    maxBots: 3,
    commissionPct: 15,
    features: [
      "3 ta bot",
      "Asosiy statistika",
      "Brand sozlash",
      "Komissiya 15%",
    ],
  },
  {
    id: "PLUS",
    label: "PLUS",
    monthlyPriceUzs: 35_250,
    maxBots: 10,
    commissionPct: 10,
    features: [
      "10 ta bot",
      "Batafsil statistika",
      "Daromad grafiklari",
      "Komissiya 10%",
    ],
    highlight: "Eng ko'p tanlanadigan",
  },
  {
    id: "BUSINESS",
    label: "BUSINESS",
    monthlyPriceUzs: 53_250,
    maxBots: "unlimited",
    commissionPct: 7,
    features: [
      "Cheksiz bot",
      "Janr, premium konversiya, faol soatlar",
      "Ustuvor qo'llab-quvvatlash",
      "Komissiya 7% (yiliga 5%)",
    ],
    highlight: "5 kun bepul sinov",
  },
];

export const TARIFF_BY_ID: Record<Tariff, TariffSpec> = TARIFFS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<Tariff, TariffSpec>,
);

export function fmtUzs(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ");
}

export function tariffLabel(t: Tariff): string {
  return TARIFF_BY_ID[t]?.label ?? t;
}
