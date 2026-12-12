export default function AdminWorkspaceContentLoading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-label="Loading workspace content">
      <div className="space-y-2">
        <div className="h-3 w-20 rounded bg-[#e8dfd1]" />
        <div className="h-8 w-56 rounded-lg bg-[#e8dfd1]" />
        <div className="h-4 w-72 max-w-full rounded bg-[#efe8dc]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
      </div>
      <div className="h-64 rounded-2xl border border-[#e9dfd1] bg-white" />
    </div>
  );
}
