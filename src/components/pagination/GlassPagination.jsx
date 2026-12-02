import { ChevronLeft, ChevronRight } from 'lucide-react';
import './GlassPagination.css';

const MAX_VISIBLE_PAGES = 5;

function buildPageRange(currentPage, totalPages) {
  if (totalPages <= MAX_VISIBLE_PAGES) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const halfWindow = Math.floor(MAX_VISIBLE_PAGES / 2);
  let startPage = Math.max(1, currentPage - halfWindow);
  let endPage = startPage + MAX_VISIBLE_PAGES - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = endPage - MAX_VISIBLE_PAGES + 1;
  }

  return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
}

export default function GlassPagination({ currentPage, totalPages, onPageChange }) {
  const visiblePages = buildPageRange(currentPage, totalPages);

  if (totalPages <= 0) return null;

  const handlePrevious = () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  };

  return (
    <nav className="da-pagination" aria-label="페이지 이동">
      <ul className="da-pagination__list">
        <li className="da-pagination__item da-pagination__item--arrow">
          <button
            type="button"
            className="da-pagination__button da-pagination__button--arrow"
            onClick={handlePrevious}
            disabled={currentPage === 1}
            aria-label="이전 페이지"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        </li>

        {visiblePages.map(page => {
          const isCurrent = page === currentPage;

          return (
            <li
              key={page}
              className={`da-pagination__item ${isCurrent ? 'is-current' : ''}`.trim()}
            >
              <button
                type="button"
                className="da-pagination__button"
                onClick={() => onPageChange(page)}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`${page}페이지`}
              >
                {page}
              </button>
            </li>
          );
        })}

        <li className="da-pagination__item da-pagination__item--arrow">
          <button
            type="button"
            className="da-pagination__button da-pagination__button--arrow"
            onClick={handleNext}
            disabled={currentPage === totalPages}
            aria-label="다음 페이지"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
