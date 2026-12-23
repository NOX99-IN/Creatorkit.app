export default function WorkspaceSkeleton() {
  return (
    <div className="workspace-skeleton" role="status" aria-label="Loading your workspace" aria-busy="true">
      <span className="skeleton-bar skeleton-title" />
      <span className="skeleton-bar skeleton-subtitle" />
      <div className="skeleton-cards" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => <div className="skeleton-card" key={index}><span className="skeleton-bar" /><span className="skeleton-bar skeleton-short" /></div>)}
      </div>
      <span className="skeleton-bar skeleton-line" />
      <span className="skeleton-bar skeleton-line" />
      <span className="skeleton-label">Opening your workspace…</span>
    </div>
  );
}
