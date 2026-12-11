const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
    {Icon && (
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
        <Icon className="h-7 w-7" />
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-100">{title}</h3>
    {description && <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
