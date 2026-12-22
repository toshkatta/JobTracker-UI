import { createContext, useContext } from 'react';

// PageLayout provides `true`, so a page inside it doesn't fill the screen or
// show the header's controls, such as the theme toggle, itself.
export const PageLayoutContext = createContext(false);

export function useIsInsidePageLayout() {
  return useContext(PageLayoutContext);
}
