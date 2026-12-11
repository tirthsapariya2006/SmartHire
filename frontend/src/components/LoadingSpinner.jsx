const LoadingSpinner = ({ size = 'md', label = '' }) => {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-12 w-12 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} animate-spin rounded-full border-indigo-500 border-t-transparent`}
        role="status"
        aria-label="Loading"
      />
      {label && <p className="text-sm font-medium text-slate-400">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
