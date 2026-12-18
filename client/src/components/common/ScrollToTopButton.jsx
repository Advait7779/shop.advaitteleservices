import React, { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';

/**
 * Floating scroll-to-top button rendered across pages once scrolled down.
 */
const ScrollToTopButton = ({ threshold = 220, offsetForChat = false }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      setVisible(window.scrollY > threshold);
    };
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll back to top"
      title="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`group fixed ${offsetForChat ? 'bottom-5 right-[76px] sm:bottom-7 sm:right-[154px]' : 'bottom-5 right-5 sm:bottom-7 sm:right-7'} z-30 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg border border-[#d7e2ec] bg-white text-[#293d54] shadow-[0_6px_18px_rgba(23,37,54,0.14)] transition-all duration-200 hover:border-[#607f9b] hover:shadow-[0_0_0_1px_rgba(56,87,117,0.22),0_10px_22px_rgba(23,37,54,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775] cursor-pointer ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <ChevronUp className="h-5 w-5 stroke-[2.25] transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
    </button>
  );
};

export default ScrollToTopButton;
