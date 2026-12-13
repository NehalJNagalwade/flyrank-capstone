import React, { useState } from "react";
import { Check, X } from "lucide-react";
import type { PricingTier } from "../types/niexcord";
import { NiexAIEmblem, NiexLogo } from "../components/NiexLogo";

interface PremiumPageProps {
  tiers: PricingTier[];
  onClose?: () => void;
}

export const PremiumPage: React.FC<PremiumPageProps> = ({ tiers, onClose }) => {
  const [billing, setBilling] = useState<"Monthly" | "Annual">("Annual");
  const [subscribedTier, setSubscribedTier] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto bg-white px-6 py-6 dark:bg-black lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <NiexLogo size={24} />
            <NiexAIEmblem size={24} />
          </div>

          <h1 className="font-display text-xl font-bold text-neutral-950 dark:text-white sm:text-2xl">
            One subscription. Everything in Niexcord.
          </h1>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Billing cycle"
              className="inline-flex rounded-full border border-neutral-200 bg-neutral-100 p-1 dark:border-[#262626] dark:bg-[#121212]"
            >
              {(["Monthly", "Annual"] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBilling(cycle)}
                  aria-pressed={billing === cycle}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    billing === cycle
                      ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                      : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                  }`}
                >
                  {cycle}
                </button>
              ))}
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close premium plans"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {tiers.map((tier) => {
            const price =
              billing === "Annual"
                ? tier.annualMonthlyPriceInr
                : tier.monthlyPriceInr;
            const isSelected = subscribedTier === tier.id;

            return (
              <section
                key={tier.id}
                aria-label={`${tier.name} plan`}
                className={`flex flex-col rounded-2xl border p-6 ${
                  tier.popular
                    ? "border-neutral-950 bg-neutral-50 dark:border-neutral-600 dark:bg-[#121212]"
                    : "border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#121212]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                    {tier.name}
                  </h2>
                  {tier.badge && (
                    <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                      {tier.badge}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {tier.audience}
                </p>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display font-mono-tabular text-4xl font-bold text-neutral-950 dark:text-white">
                    ₹{price.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-neutral-500">/month</span>
                </div>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {billing === "Annual"
                    ? tier.annualBilledText
                    : "Billed monthly · cancel anytime"}
                </p>

                <button
                  type="button"
                  onClick={() => setSubscribedTier(tier.id)}
                  className={`mt-5 w-full rounded-full py-2.5 text-xs font-semibold transition-colors ${
                    tier.popular
                      ? "bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                      : "border border-neutral-200 bg-neutral-100 text-neutral-950 hover:bg-neutral-200 dark:border-[#262626] dark:bg-[#222222] dark:text-white dark:hover:bg-[#2d2d2d]"
                  }`}
                >
                  {isSelected ? `Selected: ${tier.name}` : "Subscribe"}
                </button>

                <div className="mt-6 space-y-5 text-xs">
                  <div>
                    <p className="mb-2.5 border-b border-neutral-200 pb-1.5 font-medium text-neutral-500 dark:border-[#262626]">
                      Niex AI benefits
                    </p>
                    <ul className="space-y-2">
                      {tier.aiBenefits.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-2 text-neutral-800 dark:text-neutral-200"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="mb-2.5 border-b border-neutral-200 pb-1.5 font-medium text-neutral-500 dark:border-[#262626]">
                      Niexcord benefits
                    </p>
                    <ul className="space-y-2">
                      {tier.platformBenefits.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-2 text-neutral-800 dark:text-neutral-200"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <p className="mt-6 text-[11px] text-neutral-500">
          Prices are in INR; you&apos;ll see the exact amount, with any taxes, before you
          pay. Subscriptions renew until you cancel.
        </p>
      </div>
    </div>
  );
};
