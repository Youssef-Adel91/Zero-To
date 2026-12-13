export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy>
      <div className="h-7 w-52 bg-chip rounded-md" />
      <div className="h-3 w-80 bg-chip rounded-md mt-3" />
      <div className="grid grid-cols-2 gap-3.5 mt-7">
        <div className="h-26 bg-chip rounded-card" />
        <div className="h-26 bg-chip rounded-card" />
      </div>
      <div className="grid grid-cols-fill-356 gap-4 mt-4">
        <div className="h-80 bg-chip rounded-card" />
        <div className="h-80 bg-chip rounded-card" />
      </div>
    </div>
  )
}
