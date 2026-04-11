/**
 * Revision Scheduler based on Ebbinghaus Forgetting Curve
 *
 * Revision levels and intervals:
 * Level 0 → Just learned → Next review in 1 day
 * Level 1 → 1st review  → Next review in 3 days
 * Level 2 → 2nd review  → Next review in 7 days
 * Level 3 → 3rd review  → Next review in 14 days
 * Level 4 → Mastered    → No more scheduled reviews
 */

const REVISION_INTERVALS = {
  0: 1,   // Review after 1 day
  1: 3,   // Review after 3 days
  2: 7,   // Review after 7 days
  3: 14,  // Review after 14 days
};

/**
 * Calculate the next revision date based on current level
 */
function getNextRevisionDate(currentLevel) {
  if (currentLevel >= 4) return null; // Mastered

  const daysUntilNext = REVISION_INTERVALS[currentLevel] || 1;
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + daysUntilNext);
  nextDate.setHours(0, 0, 0, 0); // Set to start of day
  return nextDate;
}

/**
 * Calculate strength score based on revision level and time since last revision
 *
 * Uses a simplified forgetting curve:
 * Retention = e^(-t/S)
 * where t = time elapsed, S = stability (increases with each review)
 */
function calculateStrength(revisionLevel, lastRevisedDate) {
  if (revisionLevel >= 4) return 100; // Mastered

  const now = new Date();
  const lastRevised = new Date(lastRevisedDate);
  const daysSinceRevision = (now - lastRevised) / (1000 * 60 * 60 * 24);

  // Stability factor increases with each revision level
  const stabilityFactor = [1, 3, 7, 14][revisionLevel] || 1;

  // Simplified forgetting curve: strength decays exponentially
  const retention = Math.exp(-daysSinceRevision / stabilityFactor);
  const strength = Math.round(retention * 100);

  return Math.max(0, Math.min(100, strength));
}

/**
 * Process a completed revision: advance level and set next date
 */
function completeRevision(currentLevel) {
  const newLevel = Math.min(currentLevel + 1, 4);
  const nextDate = getNextRevisionDate(newLevel);

  return {
    newLevel,
    nextRevisionDate: nextDate,
    strength: 100, // Reset to 100 after revision
  };
}

/**
 * Get status label for a revision level
 */
function getRevisionStatus(level) {
  const statuses = {
    0: "New",
    1: "Learning",
    2: "Reviewing",
    3: "Almost There",
    4: "Mastered",
  };
  return statuses[level] || "Unknown";
}

/**
 * Check if a note is due for revision
 */
function isDueForRevision(nextRevisionDate) {
  if (!nextRevisionDate) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dueDate = new Date(nextRevisionDate);
  dueDate.setHours(0, 0, 0, 0);
  return dueDate <= now;
}

module.exports = {
  getNextRevisionDate,
  calculateStrength,
  completeRevision,
  getRevisionStatus,
  isDueForRevision,
  REVISION_INTERVALS,
};
