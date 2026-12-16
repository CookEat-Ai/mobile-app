import apiService from './api';
import { applyPresentationModeFromCode, enablePresentationModeByDefault } from './presentationMode';

// Access belongs to the authenticated installation and is checked by the server, which also
// says whether the code comes with presentation mode (UGC creator) or not (regular user).
// An API older than this field only knew codes that came with it.
type Access = { active: boolean; presentationMode?: boolean };
const withPresentation = (access: Access) => access.presentationMode !== false;

const listeners = new Set<() => void>();
let recentActivation = false;
/** Screens already open refresh their subscription status when a code is accepted. */
export function subscribeAccessActivated(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** True once after a code was accepted on another screen: the paywall then steps aside. */
export function consumeRecentActivation() {
  const recent = recentActivation;
  recentActivation = false;
  return recent;
}

/** `false` means a refused code. Any other failure throws, so it is not shown as a wrong code. */
export async function activateReviewerAccess(code: string): Promise<boolean> {
  const result = await apiService.activateAdminAccess(code.trim());
  if (result.error && result.status !== 403) throw new Error(result.error);
  if (result.data?.active !== true) return false;
  await applyPresentationModeFromCode(withPresentation(result.data)).catch(() => undefined);
  recentActivation = true;
  listeners.forEach(listener => listener());
  return true;
}
export async function hasReviewerAccess(): Promise<boolean> {
  try {
    const result = await apiService.getAdminAccess();
    if (result.data?.active !== true) return false;
    if (withPresentation(result.data)) await enablePresentationModeByDefault().catch(() => undefined);
    return true;
  } catch { return false; }
}
