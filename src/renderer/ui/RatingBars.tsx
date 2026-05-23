export function RatingBars({ value }: { value: number }) {
  return (
    <span className="rating-bars" aria-label={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map((rating) => (
        <span className={rating <= value ? 'filled' : ''} key={rating} />
      ))}
    </span>
  )
}
