import { createContext, useContext } from 'react';

// A layout with a header provides `true`, so a page inside it leaves the screen
// and the header's controls, such as the theme toggle, to the layout.
export const PageLayoutContext = createContext(false);

export function useIsInsidePageLayout() {
  return useContext(PageLayoutContext);
}
