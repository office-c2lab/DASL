import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

function normalizeOption(option) {
  if (typeof option === 'string' || typeof option === 'number') {
    return { label: String(option), value: option, disabled: false };
  }

  return {
    label: option.label ?? String(option.value),
    value: option.value,
    disabled: Boolean(option.disabled),
    icon: option.icon,
  };
}

export default function CustomDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  selectedLabel,
  placeholder = '선택해 주세요',
  disabled = false,
  required = false,
  className = '',
  menuClassName = '',
  floating = true,
  multiple = false,
  compact = false,
}) {
  const dropdownId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const normalizedOptions = useMemo(() => {
    const normalized = options.map(normalizeOption);
    return multiple
      ? [
          {
            value: '__select_all_action__',
            label: '전체 선택',
            selectAll: true,
            disabled: !normalized.some(option => !option.disabled),
          },
          ...normalized,
        ]
      : normalized;
  }, [options, multiple]);
  const selectedValues = multiple && Array.isArray(value) ? value : [];
  const selectableValues = normalizedOptions
    .filter(option => !option.selectAll && !option.disabled)
    .map(option => option.value);
  const allSelected =
    selectableValues.length > 0 && selectableValues.every(item => selectedValues.includes(item));
  const selectedIndex = normalizedOptions.findIndex(
    option =>
      !option.selectAll &&
      (multiple ? selectedValues.includes(option.value) : option.value === value)
  );
  const selectedOption = normalizedOptions[selectedIndex];
  const SelectedIcon = !multiple ? selectedOption?.icon : null;
  const selectedOptions = multiple
    ? selectedValues
        .map(item => normalizedOptions.find(option => !option.selectAll && option.value === item))
        .filter(Boolean)
    : [];

  useLayoutEffect(() => {
    if (!isOpen || !floating) return undefined;
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    function positionMenu(event) {
      if (event?.target instanceof Node && menu.contains(event.target)) return;
      const rect = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const left = viewport?.offsetLeft ?? 0;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      const previousScroll = menu.scrollTop;
      // Measure unrestricted content before applying viewport limits.
      Object.assign(menu.style, {
        inset: 'auto',
        width: 'max-content',
        minWidth: '0px',
        maxWidth: 'none',
        maxHeight: 'none',
      });
      const naturalWidth = menu.getBoundingClientRect().width;
      const maxWidth = Math.max(0, width - 16);
      let menuWidth = Math.min(Math.max(rect.width, naturalWidth), maxWidth);
      Object.assign(menu.style, { width: `${menuWidth}px`, maxWidth: `${maxWidth}px` });
      const below = Math.max(0, top + height - rect.bottom - 8);
      const above = Math.max(0, rect.top - top - 8);
      const contentHeight = menu.scrollHeight + 2;
      const upwards = below < contentHeight && above > below;
      const available = upwards ? above : below;
      menu.style.maxHeight = `${Math.min(contentHeight, available)}px`;
      const styles = getComputedStyle(menu);
      const borders = parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth);
      const scrollbarWidth = Math.max(0, menu.offsetWidth - menu.clientWidth - borders);
      menuWidth = Math.min(Math.max(rect.width, naturalWidth + scrollbarWidth), maxWidth);
      menu.style.width = `${menuWidth}px`;
      const menuHeight = menu.getBoundingClientRect().height;
      Object.assign(menu.style, {
        left: `${Math.max(left + 8, Math.min(rect.left, left + width - menuWidth - 8))}px`,
        top: `${Math.max(top + 4, upwards ? rect.top - 4 - menuHeight : rect.bottom + 4)}px`,
      });
      menu.scrollTop = previousScroll;
    }
    // Popovers enter the browser's top layer, above native dialogs and clipping containers.
    menu.showPopover();
    positionMenu();
    const observer = new ResizeObserver(() => positionMenu());
    observer.observe(trigger);
    window.addEventListener('resize', positionMenu);
    document.addEventListener('scroll', positionMenu, true);
    window.visualViewport?.addEventListener('resize', positionMenu);
    window.visualViewport?.addEventListener('scroll', positionMenu);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', positionMenu);
      document.removeEventListener('scroll', positionMenu, true);
      window.visualViewport?.removeEventListener('resize', positionMenu);
      window.visualViewport?.removeEventListener('scroll', positionMenu);
      menu.hidePopover();
    };
  }, [isOpen, floating, normalizedOptions]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const menu = menuRef.current;
    const option = menu?.querySelector(`[id="${dropdownId}-option-${highlightedIndex}"]`);
    if (!option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }, [isOpen, highlightedIndex, dropdownId]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = event => {
      if (!rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const openDropdown = () => {
    if (disabled) return;
    setHighlightedIndex(
      selectedIndex >= 0 && !normalizedOptions[selectedIndex].disabled
        ? selectedIndex
        : normalizedOptions.findIndex(option => !option.disabled)
    );
    setIsOpen(true);
  };

  const closeDropdown = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const selectOption = option => {
    if (option.disabled) return;
    if (multiple) {
      if (option.selectAll) {
        onChange(
          allSelected
            ? selectedValues.filter(item => !selectableValues.includes(item))
            : [...new Set([...selectedValues, ...selectableValues])],
          option
        );
        triggerRef.current?.focus();
        return;
      }
      onChange(
        selectedValues.includes(option.value)
          ? selectedValues.filter(item => item !== option.value)
          : [...selectedValues, option.value],
        option
      );
      triggerRef.current?.focus();
      return;
    }
    onChange(option.value, option);
    closeDropdown();
  };

  const moveHighlight = direction => {
    if (!normalizedOptions.length) return;

    const startIndex = highlightedIndex >= 0 ? highlightedIndex : direction > 0 ? -1 : 0;

    for (let step = 1; step <= normalizedOptions.length; step += 1) {
      const nextIndex =
        (startIndex + direction * step + normalizedOptions.length) % normalizedOptions.length;

      if (!normalizedOptions[nextIndex].disabled) {
        setHighlightedIndex(nextIndex);
        return;
      }
    }
  };

  const handleKeyDown = event => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeDropdown();
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openDropdown();
        return;
      }
      moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }

    if (isOpen && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      const indices = normalizedOptions.map((_, index) => index);
      if (event.key === 'End') indices.reverse();
      setHighlightedIndex(indices.find(index => !normalizedOptions[index].disabled) ?? -1);
      return;
    }

    if ((event.key === 'Enter' || event.key === ' ') && isOpen && highlightedIndex >= 0) {
      event.preventDefault();
      selectOption(normalizedOptions[highlightedIndex]);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`.trim()}
      onKeyDown={handleKeyDown}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? closeDropdown() : openDropdown())}
        className={`flex ${compact ? 'h-9' : 'h-12'} cursor-pointer w-full items-center justify-between gap-3 rounded-lg border bg-surface px-3 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-background disabled:text-disabled ${
          isOpen ? 'border-primary text-text' : 'border-border text-text hover:border-light-blue'
        }`}
        role="combobox"
        aria-required={required || undefined}
        aria-label={ariaLabel}
        aria-activedescendant={
          isOpen && highlightedIndex >= 0 ? `${dropdownId}-option-${highlightedIndex}` : undefined
        }
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${dropdownId}-listbox` : undefined}
      >
        {SelectedIcon && <SelectedIcon size={16} aria-hidden="true" className="shrink-0" />}
        <span className="min-w-0 flex-1 truncate">
          {selectedLabel ??
            (multiple
              ? selectedOptions.map(option => option.label).join(', ') || placeholder
              : (selectedOption?.label ?? placeholder))}
        </span>
        {multiple && selectedOptions.length > 0 && (
          <span className="shrink-0 text-xs text-primary">{selectedOptions.length}개</span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-disabled transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <ul
          ref={menuRef}
          popover={floating ? 'manual' : undefined}
          id={`${dropdownId}-listbox`}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          aria-label={ariaLabel}
          className={`${floating ? 'fixed m-0' : 'absolute mt-1 w-max min-w-full max-w-[calc(100dvw-1rem)]'} z-50 max-h-60 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-1 shadow-lg shadow-navy/10 ${menuClassName}`.trim()}
        >
          {normalizedOptions.map((option, index) => {
            const isSelected = option.selectAll
              ? allSelected
              : multiple
                ? selectedValues.includes(option.value)
                : option.value === value;
            const isHighlighted = index === highlightedIndex;
            const OptionIcon = option.icon;

            return (
              <li
                key={`${option.value}-${index}`}
                role="none"
                className={option.selectAll ? 'mb-1 border-b border-border pb-1' : undefined}
              >
                <button
                  type="button"
                  id={`${dropdownId}-option-${index}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={multiple ? event => event.preventDefault() : undefined}
                  onClick={() => selectOption(option)}
                  className={`flex min-h-9 cursor-pointer w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected
                      ? 'bg-soft-blue text-primary'
                      : isHighlighted
                        ? 'bg-background text-text'
                        : 'text-text hover:bg-background'
                  }`}
                >
                  {OptionIcon && <OptionIcon size={16} aria-hidden="true" className="shrink-0" />}
                  <span className="min-w-0 flex-1 whitespace-normal [overflow-wrap:anywhere]">
                    {option.label}
                  </span>
                  <Check
                    className={`h-4 w-4 shrink-0 ${isSelected ? '' : 'invisible'}`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
