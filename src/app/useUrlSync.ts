import { useEffect, useMemo, type MutableRefObject } from 'react';
import {
  buildShareUrl,
  readUrlParams,
  getSavedIdFromUrl,
  type ShareUrlInput,
  type UrlParams,
} from '../urlState';

export function useShareUrl(input: ShareUrlInput): string {
  const {
    seed, mode, dinoIndex, isFemale, glitchChannels, lockedChannels,
    savedSkinId, bias, aestheticTarget, albinoTint, skinCapture,
  } = input;
  return useMemo(
    () => buildShareUrl({
      seed, mode, dinoIndex, isFemale, glitchChannels, lockedChannels,
      savedSkinId, bias, aestheticTarget, albinoTint, skinCapture,
    }),
    [
      seed, mode, dinoIndex, isFemale, glitchChannels, lockedChannels,
      savedSkinId, bias, aestheticTarget, albinoTint, skinCapture,
    ],
  );
}

export function useHistoryUrlSync(shareUrl: string): void {
  useEffect(() => {
    window.history.replaceState({}, '', shareUrl);
  }, [shareUrl]);
}

export function usePopstateUrlSync(
  applyUrlParams: (p: UrlParams) => void,
  resetAppFromUrl: () => void,
): void {
  useEffect(() => {
    const onPop = () => {
      const p = readUrlParams();
      if (p) applyUrlParams(p);
      else resetAppFromUrl();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyUrlParams, resetAppFromUrl]);
}

/** Load gallery skins when ?s= changes (initial load + back/forward + URL updates). */
export function useShareLinkLoader(
  shareUrl: string,
  loadSavedSkin: (savedId: string) => void | Promise<void>,
  shareLinkLoadedRef: MutableRefObject<string | null>,
): void {
  useEffect(() => {
    const savedId = getSavedIdFromUrl(shareUrl);
    if (!savedId) return;
    if (shareLinkLoadedRef.current === savedId) return;
    shareLinkLoadedRef.current = savedId;
    void loadSavedSkin(savedId);
  }, [shareUrl, loadSavedSkin, shareLinkLoadedRef]);
}
