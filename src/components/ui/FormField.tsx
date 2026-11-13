import { type ReactNode } from 'react';
import { cn } from '@/utils';
import { Label } from '@/components/ui/Label';
import { HelpTrigger } from '@/components/help';
import type { HelpTarget } from '@/platform/help';

interface FormFieldProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
  helpTarget?: Partial<HelpTarget>;
}

export function FormField({
  label,
  error,
  helperText,
  required,
  className,
  children,
  helpTarget,
}: FormFieldProps) {
  const fieldId =
    (children as any)?.props?.id ?? (children as any)?.props?.name;

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center gap-2">
        {label && (
          <Label htmlFor={fieldId}>
            {label}
            {required && <span className="text-destructive ml-1">*</span>}
          </Label>
        )}
        {helpTarget && (
          <HelpTrigger target={helpTarget} label="Ajuda deste campo" size="sm" />
        )}
      </div>
      {children}
      {error && (
        <p
          id={typeof fieldId === 'string' ? `${fieldId}-error` : undefined}
          className="text-destructive mt-1.5 text-sm"
          role="alert"
        >
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="text-muted-foreground mt-1.5 text-sm">{helperText}</p>
      )}
    </div>
  );
}
