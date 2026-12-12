export default function DashboardContentLoading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-label="Loading dashboard content">
      <div className="space-y-2">
        <div className="h-3 w-24 rounded bg-[#e8dfd1]" />
        <div className="h-8 w-52 rounded-lg bg-[#e8dfd1]" />
        <div className="h-4 w-64 max-w-full rounded bg-[#efe8dc]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
        <div className="h-28 rounded-2xl border border-[#e9dfd1] bg-white" />
      </div>
      <div className="h-56 rounded-2xl border border-[#e9dfd1] bg-white" />
    </div>
  );
}
