import type { SecurityLevel, SecuritySignals } from 'src/protect/domain/report/security-signals';

/** A score out of 100, its level and what explains it. The breakdown is only stored and displayed here. */
export type SecurityScore = {
  score: number;
  level: SecurityLevel;
  breakdown: Record<string, unknown>;
};

/**
 * Implemented by the scoring context. Every adapter keeps these promises (see
 * tests/contracts/score-calculator.contract.ts): a score is a whole number from 0 to 100, worse
 * signals never score higher, and signals that cannot be scored are a BusinessRuleError.
 */
export abstract class ScoreCalculator {
  /** Throws a BusinessRuleError when the signals cannot be scored (out of range). */
  abstract score(signals: SecuritySignals): Promise<SecurityScore>;
  /**
   * The level a stored breakdown gives under the scoring rules in force, for the disaster recovery
   * plan. Throws a BusinessRuleError when the breakdown is not one this calculator produced.
   */
  abstract levelOf(breakdown: SecurityScore['breakdown']): Promise<SecurityLevel>;
}
