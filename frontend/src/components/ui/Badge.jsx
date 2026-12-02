export default function Badge({ variant = 'info', children, className = '' }) {
  const variants = {
    success: 'bg-[rgba(46,125,91,0.15)] text-success',
    warning: 'bg-[rgba(217,119,6,0.15)] text-warning',
    error: 'bg-[rgba(185,28,28,0.12)] text-error',
    info: 'bg-[rgba(3,105,161,0.12)] text-info',
    gold: 'bg-[rgba(212,175,55,0.15)] text-accent',
    muted: 'bg-surface2 text-muted',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}