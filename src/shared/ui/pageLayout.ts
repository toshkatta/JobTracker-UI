import { createContext, useContext } from 'react';

// A layout with a header provides `true`: a page inside it leaves the screen to
// the layout and drops controls the header has, such as the theme toggle.
export const PageLayoutContext = createContext(false);

export function useIsInsidePageLayout() {
  return useContext(PageLayoutContext);
}
