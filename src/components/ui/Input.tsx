import React, { useId } from 'react';
import { Search, AlertCircle } from 'lucide-react';

export interface BaseFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & BaseFieldProps;

const BASE_INPUT_CLASSES =
  'w-full bg-[#061026]/85 border rounded-2xl px-4 py-2.5 min-h-[44px] text-base sm:text-sm text-gio-text-primary placeholder:text-gio-text-muted gio-transition focus:outline-none';

const STATE_CLASSES = {
  normal: 'border-[#3259A8]/45 hover:border-[#4A80EA]/65 focus:border-[#38BDF8] focus:ring-2 focus:ring-[#0866F5]/30',
  error: 'border-gio-danger focus:border-gio-danger focus:ring-2 focus:ring-gio-danger/25',
  disabled:
    'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border-[var(--gio-disabled-border)] cursor-not-allowed opacity-75',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      leftIcon,
      rightElement,
      disabled,
      className = '',
      containerClassName = '',
      id,
      type = 'text',
      ...rest
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id || autoId;
    const stateStyle = disabled ? STATE_CLASSES.disabled : error ? STATE_CLASSES.error : STATE_CLASSES.normal;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-gio-text-secondary">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3.5 text-gio-text-muted pointer-events-none inline-flex items-center">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={type}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            className={[
              BASE_INPUT_CLASSES,
              stateStyle,
              type === 'number' ? 'font-mono tabular-nums' : '',
              leftIcon ? 'pl-10' : '',
              rightElement ? 'pr-10' : '',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...rest}
          />
          {rightElement && (
            <div className="absolute right-2.5 inline-flex items-center text-gio-text-muted">{rightElement}</div>
          )}
        </div>
        {error ? (
          <p role="alert" className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          helperText && <p className="text-[11px] text-gio-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export const NumberInput = React.forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>((props, ref) => (
  <Input ref={ref} type="number" inputMode="decimal" {...props} />
));
NumberInput.displayName = 'NumberInput';

export const SearchInput = React.forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'leftIcon'>>((props, ref) => (
  <Input ref={ref} type="search" enterKeyHint="search" leftIcon={<Search className="w-4 h-4" />} {...props} />
));
SearchInput.displayName = 'SearchInput';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> &
  Omit<BaseFieldProps, 'leftIcon' | 'rightElement'>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, helperText, error, disabled, className = '', containerClassName = '', id, children, ...rest }, ref) => {
    const autoId = useId();
    const selectId = id || autoId;
    const stateStyle = disabled ? STATE_CLASSES.disabled : error ? STATE_CLASSES.error : STATE_CLASSES.normal;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={selectId} className="block text-xs font-semibold text-gio-text-secondary">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={[BASE_INPUT_CLASSES, stateStyle, 'cursor-pointer', className].filter(Boolean).join(' ')}
          {...rest}
        >
          {children}
        </select>
        {error ? (
          <p role="alert" className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          helperText && <p className="text-[11px] text-gio-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> &
  Omit<BaseFieldProps, 'leftIcon' | 'rightElement'>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, disabled, className = '', containerClassName = '', id, ...rest }, ref) => {
    const autoId = useId();
    const textareaId = id || autoId;
    const stateStyle = disabled ? STATE_CLASSES.disabled : error ? STATE_CLASSES.error : STATE_CLASSES.normal;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={textareaId} className="block text-xs font-semibold text-gio-text-secondary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={[BASE_INPUT_CLASSES, stateStyle, className].filter(Boolean).join(' ')}
          {...rest}
        />
        {error ? (
          <p role="alert" className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          helperText && <p className="text-[11px] text-gio-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
