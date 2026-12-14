import { Badge } from './Badge';
import { evidencePresentation } from '../lib/evidence';
import type { EvidenceLevel } from '../types/game';

export function EvidenceBadge({ level }: { readonly level: EvidenceLevel }) {
  const presentation = evidencePresentation[level];
  return <Badge tone={presentation.tone}>{presentation.label}</Badge>;
}
