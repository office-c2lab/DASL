export default function PageActionBar({ children, label = '페이지 작업' }) {
  return (
    <div className="h-16">
      <footer
        aria-label={label}
        className="fixed right-[var(--modal-scrollbar-width,0px)] bottom-0 left-(--dasl-sidebar-width) z-20 border-t border-border bg-surface"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 px-4 py-3 sm:px-12">
          {children}
        </div>
      </footer>
    </div>
  );
}
