import { Children, isValidElement, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

const ThemedDropdown = ({
  id,
  value,
  options: providedOptions,
  children,
  onChange,
  placeholder,
  className = '',
  buttonClassName = '',
  size = 'md',
  optionClassName = '',
  required = false,
  disabled = false,
  'aria-label': ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [placement, setPlacement] = useState(null);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const options = providedOptions || Children.toArray(children)
    .filter((child) => isValidElement(child) && child.type === 'option')
    .map((child) => ({ value: child.props.value, label: child.props.children }));
  const selectedOption = options.find((option) => String(option.value) === String(value));
  const sizeClassName = {
    sm: 'h-9 px-2.5 text-xs',
    md: 'h-10 px-3 text-xs',
    lg: 'h-11 px-3 text-sm',
  }[size] || 'h-10 px-3 text-xs';

  const updatePlacement = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const edge = 8;
    const spaceAbove = Math.max(0, rect.top - edge);
    const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - edge);
    const opensUp = spaceBelow < 230 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(80, Math.min(240, opensUp ? spaceAbove : spaceBelow));
    const width = Math.min(rect.width, window.innerWidth - edge * 2);
    const left = Math.min(Math.max(edge, rect.left), window.innerWidth - width - edge);

    setPlacement({
      left,
      width,
      maxHeight,
      ...(opensUp
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    });
  };

  const openMenu = () => {
    if (disabled) return;
    updatePlacement();
    setInvalid(false);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const reposition = () => updatePlacement();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required || undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            openMenu();
          }
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-slate-50 text-left text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 ${sizeClassName} ${invalid ? 'border-rose-500 ring-2 ring-rose-100' : open ? 'border-indigo-500 bg-white ring-2 ring-indigo-100' : 'border-slate-200'} ${buttonClassName}`}
      >
        <span className="min-w-0 flex-1 truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value ?? ''}
          onChange={() => {}}
          onInvalid={(event) => {
            event.preventDefault();
            openMenu();
            setInvalid(true);
            buttonRef.current?.focus();
          }}
          className="pointer-events-none absolute h-px w-px opacity-0"
        />
      )}
      {open && placement && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          style={{
            position: 'fixed',
            left: placement.left,
            width: placement.width,
            maxHeight: placement.maxHeight,
            top: placement.top,
            bottom: placement.bottom,
          }}
          className="z-[1000] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl shadow-slate-900/15"
        >
          {options.map((option) => {
            const selected = String(option.value) === String(value);
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange?.({ target: { value: option.value } });
                  setInvalid(false);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-xs transition ${selected ? 'bg-indigo-600 font-semibold text-white' : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'} ${optionClassName}`}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {selected && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
};

export default ThemedDropdown;
