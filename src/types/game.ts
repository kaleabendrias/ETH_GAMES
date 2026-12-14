import type { ComponentType } from 'react';

export const EVIDENCE_LEVELS = ['strong', 'moderate', 'weak', 'very-weak'] as const;

export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number];

export interface GameSource {
  readonly title: string;
  readonly url: string;
  readonly supports: string;
}

export interface GameRulesProfile {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** True when the profile is a documented reconstruction rather than living practice. */
  readonly reconstruction: boolean;
}

/**
 * Metadata every catalog card, game page and rules panel can rely on.
 * Game rules must live behind the component and in pure modules, never in this
 * metadata object.
 */
export interface GameMeta {
  readonly id: string;
  readonly title: string;
  readonly altNames: readonly string[];
  readonly category: string;
  readonly region: string;
  /** Human-readable player count, for example "2 players" or "2 teams". */
  readonly players: string;
  readonly summary: string;
  readonly evidence: EvidenceLevel;
  readonly evidenceNote: string;
  readonly rulesProfiles: readonly GameRulesProfile[];
  /** Required. State what is reconstructed, adapted or disputed. */
  readonly reconstructionNote: string;
  readonly sources: readonly GameSource[];
}

/** Optional communication channel from a game module to the shell's live region. */
export interface GameComponentProps {
  readonly onAnnounce?: (message: string) => void;
}

/** The default export contract for an independently implemented game module. */
export interface GameModule {
  readonly default: ComponentType<GameComponentProps>;
}

export type GameModuleLoader = () => Promise<GameModule>;

/**
 * A registered game. The implementation is loaded only when its route is opened.
 * The shell remounts the component on restart, so local game state starts clean.
 */
export interface GameDefinition extends GameMeta {
  readonly load: GameModuleLoader;
}
