export default function Loading() {
  return (
    <div role="status" className="container py-6">
      <span className="sr-only">Loading marketplace</span>
      <div className="shimmer h-16 mb-4" />
      <div className="shimmer h-72" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
        {[1, 2, 3, 4].map((i) => (
          <div className="shimmer h-56" key={i} />
        ))}
      </div>
    </div>
  );
}
