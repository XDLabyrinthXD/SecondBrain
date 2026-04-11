import { getStrengthLevel } from "../utils/helpers";

export default function StrengthBar({ strength, showLabel = true }) {
  const level = getStrengthLevel(strength);

  return (
    <div>
      <div className="strength-bar-container">
        <div
          className={`strength-bar ${level}`}
          style={{ width: `${strength}%` }}
        />
      </div>
      {showLabel && (
        <div className={`strength-label ${level}`}>
          <span>{strength}%</span>
          <span>retention</span>
        </div>
      )}
    </div>
  );
}
