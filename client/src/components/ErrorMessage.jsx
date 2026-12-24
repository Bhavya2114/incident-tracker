export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;

  return (
    <div className="error" role="alert">
      <span>{error.message}</span>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
