export type Tariff = "BEPUL" | "CORE" | "PLUS" | "BUSINESS";

export interface TariffLimits {
  tariff: Tariff;
  maxBots: number;
  canMonetize: boolean;
  canCustomBranding: boolean;
  canDetailedStats: boolean;
  commissionPct: number;
  monthlyPriceUzs: number;
}

export const TARIFF_LIMITS: Record<Tariff, TariffLimits> = {
  BEPUL: {
    tariff: "BEPUL",
    maxBots: 1,
    canMonetize: false,
    canCustomBranding: false,
    canDetailedStats: false,
    commissionPct: 20,
    monthlyPriceUzs: 0,
  },
  CORE: {
    tariff: "CORE",
    maxBots: 3,
    canMonetize: true,
    canCustomBranding: false,
    canDetailedStats: false,
    commissionPct: 15,
    monthlyPriceUzs: 17_450,
  },
  PLUS: {
    tariff: "PLUS",
    maxBots: 10,
    canMonetize: true,
    canCustomBranding: true,
    canDetailedStats: true,
    commissionPct: 10,
    monthlyPriceUzs: 35_250,
  },
  BUSINESS: {
    tariff: "BUSINESS",
    maxBots: 50,
    canMonetize: true,
    canCustomBranding: true,
    canDetailedStats: true,
    commissionPct: 7,
    monthlyPriceUzs: 53_250,
  },
};

export function tariffLimits(t: Tariff): TariffLimits {
  return TARIFF_LIMITS[t];
}

/**
 * Volume-tier commission for owners with >= 5000 UZS monthly gross.
 * Drops the rate to 5% once the owner is doing serious volume.
 */
export function effectiveCommissionPct(baseTariff: Tariff, monthlyGrossUzs: number): number {
  const base = TARIFF_LIMITS[baseTariff].commissionPct;
  if (monthlyGrossUzs >= 5_000_000) return Math.min(base, 5);
  return base;
}
