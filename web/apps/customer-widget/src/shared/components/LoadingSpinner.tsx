/**
 * Loading spinner with glassmorphic backdrop.
 *
 * Used as a loading indicator across widget features with
 * configurable size and optional status message.
 */

type LoadingSpinnerProps = {
  /** Optional loading message displayed below the spinner. */
  readonly message?: string;
  /** Spinner size. Default: 'md'. */
  readonly size?: 'sm' | 'md' | 'lg';
};

const SIZE_MAP = {
  sm: 'w-6 h-6 border-2',
  md: 'w-10 h-10 border-3',
  lg: 'w-14 h-14 border-4',
} as const;

export function LoadingSpinner({ message, size = 'md' }: LoadingSpinnerProps) {
  return (
    <div
      className="flex flex-col items-center justify-center p-8 animate-fade-in"
      role="status"
      aria-label={message ?? 'Loading'}
    >
      <div
        className={`${SIZE_MAP[size]} border-primary/20 border-t-primary rounded-full animate-spin mb-4`}
      />

      {message && (
        <p className="text-sm font-medium text-primary-foreground animate-pulse">
          {message}
        </p>
      )}

      <span className="sr-only">{message ?? 'Loading...'}</span>
    </div>
  );
}
