import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Loader2, X } from 'lucide-react'
import { cx } from '../../lib/format'

/* Buttons ------------------------------------------------------------------ */

type Variant = 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const base = 'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background,color,box-shadow,transform] duration-200 ease-[var(--ease-paper)] active:translate-y-px disabled:opacity-50 whitespace-nowrap'
const variants: Record<Variant, string> = {
  primary: 'bg-terracotta text-paper hover:bg-terracotta-deep shadow-[0_10px_24px_-14px_rgba(150,69,48,.9)]',
  secondary: 'bg-ink text-paper hover:bg-[#433d49]',
  ghost: 'border border-ink/15 bg-white/50 text-ink hover:border-ink/40 hover:bg-white',
  quiet: 'text-ink hover:bg-ink/5',
  danger: 'bg-danger/10 text-danger hover:bg-danger/15',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-6 text-[0.95rem]',
  lg: 'h-14 px-8 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string) {
  return cx(base, variants[variant], sizes[size], extra)
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', size = 'md', className, ...rest }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}

/* Form fields -------------------------------------------------------------- */

interface FieldWrap {
  label: string
  error?: string
  hint?: string
  optional?: boolean
}

function FieldShell({ id, label, error, hint, optional, children, counter }: FieldWrap & { id: string; children: ReactNode; counter?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
          {optional && <span className="ml-1.5 font-normal text-ink-faint">(optional)</span>}
        </label>
        {counter}
      </div>
      {children}
      {error ? (
        <p id={`${id}-err`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldWrap>(function TextField({ label, error, hint, optional, id, className, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} error={error} hint={hint} optional={optional}>
      <input ref={ref} id={fid} className={cx('input-base', className)} aria-invalid={!!error || undefined} aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined} {...rest} />
    </FieldShell>
  )
})

export function TextArea({ label, error, hint, optional, id, className, maxLength, value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrap) {
  const auto = useId()
  const fid = id ?? auto
  const len = typeof value === 'string' ? value.length : 0
  return (
    <FieldShell
      id={fid}
      label={label}
      error={error}
      hint={hint}
      optional={optional}
      counter={maxLength ? <span className={cx('text-xs tabular-nums', len > maxLength * 0.9 ? 'text-terracotta' : 'text-ink-faint')}>{len}/{maxLength}</span> : undefined}
    >
      <textarea id={fid} className={cx('input-base min-h-28 resize-y leading-relaxed', className)} maxLength={maxLength} value={value} aria-invalid={!!error || undefined} aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined} {...rest} />
    </FieldShell>
  )
}

export function SelectField({ label, error, hint, optional, id, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & FieldWrap) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} error={error} hint={hint} optional={optional}>
      <select id={fid} className={cx('input-base appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%235D5664%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10', className)} aria-invalid={!!error || undefined} {...rest}>
        {children}
      </select>
    </FieldShell>
  )
}

/* Misc --------------------------------------------------------------------- */

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'lavender' | 'terracotta' | 'success' | 'danger'; className?: string }) {
  const tones = {
    neutral: 'bg-cream text-ink-soft',
    lavender: 'bg-mist text-lavender-deep',
    terracotta: 'bg-blush text-terracotta-deep',
    success: 'bg-[#E3EDE4] text-success',
    danger: 'bg-[#F4DEDA] text-danger',
  }
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone], className)}>{children}</span>
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-ink-soft">
      <Loader2 className="size-5 animate-spin text-lavender" aria-hidden />
      <span className="text-sm">{label}…</span>
    </div>
  )
}

export function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="fold-border flex flex-col items-center rounded-[var(--radius-card)] px-6 py-14 text-center">
      {icon && <div className="mb-4 text-lavender">{icon}</div>}
      <h3 className="text-2xl">{title}</h3>
      {body && <p className="mt-2 max-w-md text-ink-soft">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4DEDA] px-5 py-4 text-sm text-danger">
      <span>{children}</span>
      {onRetry && (
        <button className="font-medium underline underline-offset-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx('m-auto w-[calc(100%-2rem)] rounded-[var(--radius-panel)] bg-paper p-0 text-ink shadow-[0_30px_80px_-30px_rgba(46,42,51,.6)] backdrop:bg-ink/35 backdrop:backdrop-blur-[2px]', wide ? 'max-w-2xl' : 'max-w-lg')}
    >
      {open && (
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <h2 className="text-3xl">{title}</h2>
            <button onClick={onClose} className="-mr-2 -mt-1 rounded-full p-2 text-ink-soft hover:bg-ink/5" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 40 40" className="size-8 shrink-0" aria-hidden>
        <polygon points="6,14 34,14 34,36 6,36" fill={light ? '#F3EDE3' : '#2E2A33'} />
        <polygon points="4,8 36,8 36,15 4,15" fill={light ? '#E5D9C6' : '#5D5664'} />
        <rect x="18" y="8" width="4" height="28" fill="#B4593F" />
        <circle cx="27" cy="26" r="5" fill="none" stroke="#9C8FBF" strokeWidth="2.4" />
        <path d="M30.5 29.5 35 34" stroke="#9C8FBF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className={cx('font-display text-[1.45rem] leading-none tracking-[-0.01em]', light ? 'text-paper' : 'text-ink')}>Gift Detective</span>
    </span>
  )
}

export function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-6xl px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
      <h1 className="max-w-3xl text-5xl sm:text-6xl">{title}</h1>
      {intro && <p className="mt-5 max-w-2xl text-lg text-ink-soft">{intro}</p>}
      {children}
    </header>
  )
}
