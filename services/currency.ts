import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { useEffect, useSyncExternalStore } from 'react';

// Same rates as the API (checked by test-currency), so a converted plan matches a new one.
import exchangeRates from '../constants/ExchangeRates.json';
import type { CostEstimate } from './api';

const KEY = 'app_currency';
const rates: Record<string, number> = exchangeRates.perEUR;
export const CURRENCY_OPTIONS = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'MXN', 'BRL', 'ARS', 'CLP', 'COP', 'PEN', 'UYU',
  'MAD', 'DZD', 'TND', 'XOF', 'XAF', 'EGP', 'AED', 'SAR', 'TRY', 'PLN', 'CZK', 'RON', 'SEK', 'NOK', 'DKK', 'JPY', 'INR'] as const;
export type CurrencyOption = typeof CURRENCY_OPTIONS[number];

let preferred: CurrencyOption | null = null;
let hydrated: Promise<void> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const isOption = (value: unknown): value is CurrencyOption => CURRENCY_OPTIONS.includes(value as CurrencyOption);

function hydrate() {
  return hydrated ||= AsyncStorage.getItem(KEY).then(value => {
    if (isOption(value)) { preferred = value; emit(); }
  }).catch(() => { hydrated = undefined; });
}
/** Currency of the phone's region, used until the user picks another one. */
export function deviceCurrency(): string | undefined {
  return Localization.getLocales()?.[0]?.currencyCode || undefined;
}
/** Currency for new plans and budgets. The country, and so the price level, never changes with it. */
export async function currentCurrency(): Promise<string | undefined> {
  await hydrate();
  return preferred || deviceCurrency();
}
/** null follows the phone's region again. */
export async function savePreferredCurrency(value: CurrencyOption | null): Promise<void> {
  await hydrate();
  if (value) await AsyncStorage.setItem(KEY, value); else await AsyncStorage.removeItem(KEY);
  preferred = value; emit();
}
export function usePreferredCurrency(): CurrencyOption | null {
  useEffect(() => { void hydrate(); }, []);
  return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => preferred, () => null);
}
/** Amounts keep their original currency when either rate is unknown. */
export function currencyConversion(from: string, to?: string | null): { currency: string; rate: number } {
  return to && to !== from && rates[from] && rates[to] ? { currency: to, rate: rates[to] / rates[from] } : { currency: from, rate: 1 };
}
export function useCurrencyConversion(from?: string) {
  const chosen = usePreferredCurrency();
  return currencyConversion(from || 'EUR', chosen || deviceCurrency());
}
export function convertCost<T extends CostEstimate | undefined>(cost: T, to?: string): T {
  if (!cost) return cost;
  const { currency, rate } = currencyConversion(cost.currency, to);
  const convert = (value: number | null) => value === null ? null : value * rate;
  return currency === cost.currency ? cost : { ...cost, currency, amount: convert(cost.amount), perServing: convert(cost.perServing),
    low: convert(cost.low), high: convert(cost.high), knownAmount: cost.knownAmount * rate };
}
