import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  CalendarCheck,
  Stethoscope,
  Syringe,
  HeartPulse,
  Sparkles,
  Scissors,
  FlaskConical,
  Siren,
  Apple,
  PawPrint,
  X,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AppointmentStatus } from '../../types';

export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} | PetNova` : 'PetNova – Pet Care & Veterinary Hospital';
  }, [title]);
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'demo';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#087F78] text-white hover:bg-[#066660] border border-[#087F78] shadow-xs',
    secondary: 'bg-[#E8F7F4] text-[#087F78] hover:bg-[#d5f0ea] border border-[#CBEBE4]',
    outline: 'bg-white text-[#087F78] border border-[#087F78] hover:bg-[#E8F7F4]',
    demo: 'bg-[#FFF3E8] text-[#9E341F] border border-[#FF8066] hover:bg-[#ffe5cf]',
    danger: 'bg-[#C93B2B] text-white hover:bg-[#a82e20] border border-[#C93B2B]',
    ghost: 'bg-transparent text-[#263B46] hover:bg-[#F7FBFA] border border-transparent',
  };
  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3.5 py-2 text-xs min-h-[38px]',
    md: 'px-4 py-2.5 text-sm min-h-[44px]',
    lg: 'px-6 py-3 text-base min-h-[48px]',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: AppointmentStatus | string }) {
  const map: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
    pending: {
      label: 'Pending',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#FFF3E8] text-[#8F3A00] border-[#F6CFA8]',
    },
    confirmed: {
      label: 'Confirmed',
      icon: <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#E8F7F4] text-[#087F78] border-[#BBE5DC]',
    },
    completed: {
      label: 'Completed',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#ECFDF3] text-[#14532D] border-[#BBF7D0]',
    },
    cancelled: {
      label: 'Cancelled',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    },
    new: {
      label: 'New',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#FFF3E8] text-[#8F3A00] border-[#F6CFA8]',
    },
    in_review: {
      label: 'In Review',
      icon: <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#E8F7F4] text-[#087F78] border-[#BBE5DC]',
    },
    resolved: {
      label: 'Resolved',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      cls: 'bg-[#ECFDF3] text-[#14532D] border-[#BBF7D0]',
    },
  };
  const cfg = map[status] ?? {
    label: status,
    icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    cls: 'bg-[#F7FBFA] text-[#263B46] border-[#DCEBE8]',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap', cfg.cls)}>
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
}

export function ServiceIcon({ name, className = 'w-6 h-6' }: { name: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    Stethoscope: <Stethoscope className={className} aria-hidden="true" />,
    Syringe: <Syringe className={className} aria-hidden="true" />,
    HeartPulse: <HeartPulse className={className} aria-hidden="true" />,
    Sparkles: <Sparkles className={className} aria-hidden="true" />,
    Scissors: <Scissors className={className} aria-hidden="true" />,
    FlaskConical: <FlaskConical className={className} aria-hidden="true" />,
    Siren: <Siren className={className} aria-hidden="true" />,
    Apple: <Apple className={className} aria-hidden="true" />,
  };
  return <>{icons[name] ?? <Stethoscope className={className} aria-hidden="true" />}</>;
}

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export function SafeImage({ src, alt, className = '', fallbackLabel, eager = false }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-[#E8F7F4] to-[#FFF3E8] text-[#087F78] p-4 text-center',
          className
        )}
      >
        <PawPrint className="w-8 h-8 mb-1.5 opacity-80" aria-hidden="true" />
        {fallbackLabel && <span className="text-xs font-semibold text-[#263B46]">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[#E8F7F4]', className)} aria-hidden="true" />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] px-6 py-12">
      <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mb-3">
        {icon ?? <PawPrint className="w-6 h-6" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-[#263B46]">{title}</h3>
      <p className="text-sm text-[#5B6B74] max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-xl',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#263B46]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'relative w-full bg-white rounded-2xl border border-[#DCEBE8] shadow-xl max-h-[90vh] flex flex-col overflow-hidden',
          maxWidthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCEBE8] bg-[#F7FBFA]">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#263B46]">
              {title}
            </h2>
            {description && <p className="text-xs text-[#5B6B74] mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-lg text-[#5B6B74] hover:text-[#263B46] hover:bg-white min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', destructive ? 'bg-[#FEF2F2] text-[#C93B2B]' : 'bg-[#FFF3E8] text-[#9E341F]')}>
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="text-sm text-[#5B6B74] leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button type="button" variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7FBFA] p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#DCEBE8] p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-[#C93B2B] mx-auto mb-3" />
            <h1 className="text-xl font-bold text-[#263B46]">Something went wrong</h1>
            <p className="text-sm text-[#5B6B74] mt-2">{this.state.message || 'An unexpected error occurred.'}</p>
            <Button className="mt-5" onClick={() => window.location.assign('/')}>
              Return Home
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
