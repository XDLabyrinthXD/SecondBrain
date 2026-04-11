export default function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div className="loading-container">
      <div className="loading-spinner" />
      <div className="loading-text">
        {text}
        <div className="loading-pulse" style={{ marginTop: 8 }}>
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
  );
}
