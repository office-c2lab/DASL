import { useEffect, useRef, useState } from 'react';

export default function useAdaptiveRowsPerPage({ maxRows = Infinity, rowHeight = 54 } = {}) {
  const containerRef = useRef(null);
  const [rowsPerPage, setRowsPerPage] = useState(Math.min(maxRows, 10));
  const [reserveHeight, setReserveHeight] = useState(80);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let frame;

    function measure() {
      if (!container.getClientRects().length) return;
      const main = container.closest('main');
      const mainPadding = main ? parseFloat(getComputedStyle(main).paddingBottom) : 0;
      const gap = parseFloat(getComputedStyle(container).marginBottom) || 0;
      const paginationHeight =
        container.parentElement.querySelector('[data-pagination-bar]')?.getBoundingClientRect()
          .height ?? 65;
      const bottomGap = 16;
      setReserveHeight(Math.max(0, paginationHeight + bottomGap - mainPadding - gap));
      const listHeader =
        container.querySelector('[data-table-list-header]')?.getBoundingClientRect().height ?? 0;
      const tableHeader = container.querySelector('thead')?.getBoundingClientRect().height ?? 44;
      const rowHeights = Array.from(
        container.querySelectorAll('[data-table-row]'),
        row => row.getBoundingClientRect().height
      );
      const measuredRowHeight = rowHeights.length ? Math.max(...rowHeights) : rowHeight;
      const tableScroller = container.querySelector('table')?.parentElement;
      const scrollbarHeight = tableScroller
        ? tableScroller.offsetHeight - tableScroller.clientHeight
        : 0;
      const containerTop = container.getBoundingClientRect().top + window.scrollY;
      const availableHeight =
        (window.visualViewport?.height ?? window.innerHeight) -
        containerTop -
        listHeader -
        tableHeader -
        paginationHeight -
        bottomGap -
        scrollbarHeight -
        4;
      setRowsPerPage(
        Math.max(1, Math.min(maxRows, Math.floor(availableHeight / measuredRowHeight)))
      );
    }

    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    scheduleMeasure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(container);
    window.addEventListener('resize', scheduleMeasure);
    window.visualViewport?.addEventListener('resize', scheduleMeasure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', scheduleMeasure);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
    };
  }, [maxRows, rowHeight]);

  return { containerRef, rowsPerPage, reserveHeight };
}
