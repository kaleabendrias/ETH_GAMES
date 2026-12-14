import type { EvidenceLevel } from '../types/game';
import type { BadgeTone } from '../types/ui';

interface EvidencePresentation {
  readonly label: string;
  readonly tone: BadgeTone;
  readonly description: string;
}

export const evidencePresentation: Record<EvidenceLevel, EvidencePresentation> = {
  strong: {
    label: 'Strong evidence',
    tone: 'positive',
    description: 'Multiple independent sources, or a detailed primary account corroborated by another source.',
  },
  moderate: {
    label: 'Moderate evidence',
    tone: 'caution',
    description: 'One detailed source, or several brief sources that agree on the core, with named gaps.',
  },
  weak: {
    label: 'Weak evidence',
    tone: 'danger',
    description: 'A name, a genre, a one-line description or a single promotional source; no complete rules.',
  },
  'very-weak': {
    label: 'Very weak evidence',
    tone: 'neutral',
    description: 'Only a bare genre label or a single unverified mention; no documented rules at all.',
  },
};
