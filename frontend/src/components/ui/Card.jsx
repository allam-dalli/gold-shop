export default function Card({ children, hover = false, className = '', ...props }) {
  return (
    <div
      className={`bg-surface border border-line rounded-lg p-4 ${
        hover ? 'transition-all hover:shadow-lg' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}