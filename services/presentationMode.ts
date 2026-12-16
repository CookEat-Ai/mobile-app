import { useEffect, useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';

/**
 * Presentation mode: filming comforts for demos (no automatic help, plan deletion…).
 * It never grants access, and has no code of its own: the server says whether the access
 * code entered in the app comes with it (see reviewerAccess).
 */
const KEY = 'cookeat_presentation_mode';
const ON = 'enabled';
const OFF = 'disabled';
// Value stored up to 1.8.2, when the mode had its own code: those installations keep it on.
const LEGACY_ON = '6c55589fb804a57bfee80a765b5334852c9395d54fd73d59f0b6607ed37a6a3d';
let enabled = false;
let preference: string | null = null;
let hydrated: Promise<void> | undefined;
const listeners = new Set<() => void>();
function emit() { listeners.forEach(listener => listener()); }
export function hydratePresentationMode() {
  return hydrated ||= SecureStore.getItemAsync(KEY).then(value => { preference = value; enabled = value === ON || value === LEGACY_ON; emit(); }).catch(error => { hydrated = undefined; throw error; });
}
export async function isPresentationModeEnabled() {
  await hydratePresentationMode();
  return enabled;
}
export function usePresentationMode() {
  useEffect(() => { void hydratePresentationMode().catch(() => undefined); }, []);
  return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => enabled, () => false);
}
/** Entering a code is an explicit choice: it applies what that code comes with. */
export async function applyPresentationModeFromCode(on: boolean) {
  await hydratePresentationMode();
  if (on) await SecureStore.setItemAsync(KEY, ON);
  else if (preference !== null) await SecureStore.deleteItemAsync(KEY);
  preference = on ? ON : null;
  enabled = on; emit();
}
/** Called only after the server confirms access with presentation mode; keep manual opt-outs. */
export async function enablePresentationModeByDefault() {
  await hydratePresentationMode();
  if (preference !== null) return;
  await SecureStore.setItemAsync(KEY, ON);
  preference = ON;
  enabled = true; emit();
}
export async function disablePresentationMode() {
  await hydratePresentationMode();
  await SecureStore.setItemAsync(KEY, OFF);
  preference = OFF;
  enabled = false; emit();
}
