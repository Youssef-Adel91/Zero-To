export default function Loading() {
  return (
    <div className="min-h-screen bg-paper px-9 py-12 animate-pulse" aria-busy>
      <div className="mx-auto w-full max-w-900">
        <div className="h-1 w-full bg-chip rounded-full" />
        <div className="h-3 w-52 bg-chip rounded-md mt-4" />
        <div className="h-8 w-105 bg-chip rounded-md mt-6" />
        <div className="h-4 w-140 bg-chip rounded-md mt-3" />
        <div className="h-70 bg-chip rounded-card mt-6" />
      </div>
    </div>
  )
}
