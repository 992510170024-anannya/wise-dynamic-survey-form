/**
 * Renders the railway-themed loading spinner.
 * @returns {JSX.Element}
 */
function LoadingSpinner() {
  return (
    <div className="loading-spinner" role="status" aria-live="polite" aria-label="Loading">
      <div className="loading-wheel" />
      <span>Loading</span>
    </div>
  );
}

export default LoadingSpinner;