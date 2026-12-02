import GlassPagination from './GlassPagination';

export default function FixedPaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  reserveHeight,
}) {
  if (totalPages <= 0) return null;

  return (
    <div
      className="h-20"
      data-pagination-reserve
      style={reserveHeight === undefined ? undefined : { height: reserveHeight }}
    >
      <div
        data-pagination-bar
        className="fixed right-[var(--modal-scrollbar-width,0px)] bottom-0 left-(--dasl-sidebar-width) z-20 flex h-(--dasl-bottom-bar-height) items-center border-t border-border bg-surface py-3"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-12">
          <GlassPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      </div>
    </div>
  );
}
