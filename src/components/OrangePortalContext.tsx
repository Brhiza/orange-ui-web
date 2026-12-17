import { createContext, useContext } from 'react';

const OrangePortalContext = createContext<HTMLElement | null>(null);

export const OrangePortalProvider = OrangePortalContext.Provider;

export function useOrangePortalContainer(): HTMLElement | undefined {
  return useContext(OrangePortalContext) ?? undefined;
}
