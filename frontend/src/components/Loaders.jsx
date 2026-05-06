export function ProductSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="aspect-square shimmer-bg" />
      <div className="p-4 space-y-3">
        <div className="h-3 shimmer-bg w-1/3" />
        <div className="h-4 shimmer-bg w-full" />
        <div className="h-4 shimmer-bg w-3/4" />
        <div className="h-5 shimmer-bg w-1/4" />
      </div>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-noir-700 border-t-gold-500 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-noir-500 text-sm font-mono tracking-widest">LOADING</p>
      </div>
    </div>
  );
}
