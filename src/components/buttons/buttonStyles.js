export const secondaryButtonClass =
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-muted transition-colors hover:bg-background hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted';

export const destructiveButtonClass =
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-error px-4 text-sm font-semibold text-surface transition-colors hover:bg-error/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:bg-border disabled:text-muted';

const primaryButtonBaseClass =
  'inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold text-surface focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-border disabled:text-muted';

export const primaryButtonClass = `${primaryButtonBaseClass} bg-primary hover:bg-deep-blue focus-visible:outline-primary`;

export const deepPrimaryButtonClass = `${primaryButtonBaseClass} bg-deep-blue hover:bg-deep-blue/90 focus-visible:outline-deep-blue`;
