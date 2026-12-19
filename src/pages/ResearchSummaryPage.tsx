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
        <p className="eyebrow">Research archive</p>
        <h1>How we researched the games</h1>
        <p className="lede">
          See which sources we consulted, how we compared accounts of the same game and which questions remain open.
        </p>
      </header>
      <MarkdownContent source={summary} className="markdown-content summary-document" />
    </article>
  );
}
