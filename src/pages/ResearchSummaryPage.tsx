import { Link, useLoaderData } from 'react-router-dom';
import { loadResearchDossier } from '../data/dossiers';
import { MarkdownContent } from '../components/MarkdownContent';
import { usePageTitle } from '../lib/usePageTitle';

export async function researchSummaryLoader(): Promise<string> {
  const loadSummary = loadResearchDossier('_research-summary');
  if (loadSummary === undefined) {
    throw new Response('Research summary not found', { status: 404, statusText: 'Not found' });
  }
  return loadSummary;
}

export function ResearchSummaryPage() {
  usePageTitle('Research methodology & scope');
  const summary = useLoaderData() as string;

  return (
    <article className="research-summary-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/research">Research archive</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Methodology &amp; scope</span>
      </nav>
      <header className="simple-page-header">
        <p className="eyebrow">Pass-two research summary</p>
        <h1>Methodology, coverage &amp; limitations.</h1>
        <p className="lede">
          The complete research summary records discovery methods, access limits, deduplication,
          evidence classifications, unresolved questions and the scope-exhaustion assessment.
        </p>
      </header>
      <MarkdownContent source={summary} className="markdown-content summary-document" />
    </article>
  );
}
