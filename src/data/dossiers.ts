const dossierModules = import.meta.glob<string>('../../research/*.md', {
  query: '?raw',
  import: 'default',
});

export function loadResearchDossier(id: string): Promise<string> | undefined {
  const loader = dossierModules[`../../research/${id}.md`];
  return loader === undefined ? undefined : loader();
}
