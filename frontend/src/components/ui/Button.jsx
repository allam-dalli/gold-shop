export default function Button({
  variant = 'primary',
  size = 'md',
  state = 'normal',
  children,
  className = '',
  ...props
}) {
  const sizes = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-11 px-5 text-base',
    lg: 'h-12 px-7 text-lg',
  };

  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-page';

  const variants = {
    primary: {
      normal: 'bg-primary text-primaryText hover:bg-primaryHover',
      hover: 'bg-primaryHover text-primaryText',
      disabled: 'bg-primary text-primaryText opacity-50 cursor-not-allowed',
      loading: 'bg-primary text-primaryText opacity-80 cursor-wait',
    },
    secondary: {
      normal: 'border border-accent text-accent hover:bg-surface2',
      hover: 'bg-surface2 border border-accent text-accent',
      disabled: 'border border-accent text-accent opacity-50 cursor-not-allowed',
      loading: 'border border-accent text-accent opacity-80 cursor-wait',
    },
    ghost: {
      normal: 'text-fg hover:bg-surface2',
      hover: 'bg-surface2 text-fg',
      disabled: 'text-fg opacity-50 cursor-not-allowed',
      loading: 'text-fg opacity-80 cursor-wait',
    },
    danger: {
      normal: 'bg-error text-white hover:opacity-90',
      hover: 'bg-error text-white opacity-90',
      disabled: 'bg-error text-white opacity-50 cursor-not-allowed',
      loading: 'bg-error text-white opacity-80 cursor-wait',
    },
  };

  const isDisabled = state === 'disabled' || state === 'loading';
  const isLoading = state === 'loading';

  return (
    <button
      type="button"
      disabled={isDisabled}
      className={`${base} ${sizes[size]} ${variants[variant][state]} ${className}`}
      {...props}
    >
      {isLoading && (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}