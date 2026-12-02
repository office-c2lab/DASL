import { useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

let portalCount = 0;
let restoreSpacing;

export default function ModalPortal({ children }) {
  useLayoutEffect(() => {
    if (portalCount++ === 0) {
      const root = document.documentElement;
      const body = document.body;
      const scrollbarWidth = window.innerWidth - root.clientWidth;
      const previousPadding = body.style.paddingRight;
      const previousCompensation = root.style.getPropertyValue('--modal-scrollbar-width');
      if (scrollbarWidth > 0) {
        body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + scrollbarWidth}px`;
      }
      root.style.setProperty('--modal-scrollbar-width', `${scrollbarWidth}px`);
      restoreSpacing = () => {
        body.style.paddingRight = previousPadding;
        if (previousCompensation)
          root.style.setProperty('--modal-scrollbar-width', previousCompensation);
        else root.style.removeProperty('--modal-scrollbar-width');
      };
    }
    return () => {
      if (--portalCount === 0) restoreSpacing();
    };
  }, []);

  return createPortal(children, document.body);
}
