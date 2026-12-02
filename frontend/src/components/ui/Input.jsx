export default function Input({ label, error, helperText, id, className = '', ...props }) {
  const inputId = id || `input-${Math.random().toString(36).slice(2, 9)}`;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="block mb-1.5 text-sm font-medium text-fg">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full h-11 px-3 rounded-md bg-surface text-fg border transition-colors focus:outline-none placeholder:text-muted/60 disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? 'border-error focus:border-error focus:ring-2 focus:ring-error/20'
            : 'border-line focus:border-accent focus:ring-2 focus:ring-accent/20'
        }`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-sm text-error">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-sm text-muted">{helperText}</p>
      ) : null}
    </div>
  );
}