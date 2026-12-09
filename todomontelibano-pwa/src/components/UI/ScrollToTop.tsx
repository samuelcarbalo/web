import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { discardReturnScroll, takeReturnScroll } from '../../lib/authRedirect';

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      discardReturnScroll(pathname);
      const id = decodeURIComponent(hash.slice(1));
      let attempts = 0;
      let timer = 0;
      const tick = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ block: 'start' });
          return;
        }
        attempts += 1;
        if (attempts < 12) timer = window.setTimeout(tick, 80);
      };
      window.scrollTo(0, 0);
      tick();
      return () => window.clearTimeout(timer);
    }

    const y = takeReturnScroll(pathname);
    window.scrollTo(0, y ?? 0);
    return undefined;
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;