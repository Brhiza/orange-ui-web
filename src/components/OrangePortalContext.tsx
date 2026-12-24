import { createContext, useContext } from 'react';

export type OrangePortalContainer = Element | DocumentFragment | null;

const OrangePortalContext = createContext<OrangePortalContainer>(null);

export interface OrangePortalProviderProps {
  value: OrangePortalContainer;
  children: React.ReactNode;
}

/**
 * Provides a portal mount container for nested overlays.
 * Passing `null` preserves the nearest valid ancestor container rather than resetting to `document.body`.
 */
export function OrangePortalProvider({ value, children }: OrangePortalProviderProps) {
  const parent = useContext(OrangePortalContext);
  const resolved = value ?? parent ?? null;
  return <OrangePortalContext.Provider value={resolved}>{children}</OrangePortalContext.Provider>;
}

export function useOrangePortalContainer(): Element | DocumentFragment | undefined {
  const ctx = useContext(OrangePortalContext);
  if (typeof document !== 'undefined' && document.fullscreenElement) {
    return document.fullscreenElement;
  }
  return ctx ?? undefined;
}
