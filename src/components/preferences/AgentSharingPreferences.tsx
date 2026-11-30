import type { AgentSharing } from '../../editorSharing.ts';
export default function AgentSharingPreferences({ project, value, onChange, error, saving }: {
  project: string; value: AgentSharing; onChange: (patch: Partial<AgentSharing>) => Promise<void>; error: string; saving: boolean;
}) {
  return <section className="preference-section" aria-labelledby="agent-sharing-title">
    <h3 id="agent-sharing-title">Contexte des agents · {project}</h3>
    <label className="preference-field"><span><input type="checkbox" disabled={saving} checked={value.editor} onChange={event => void onChange({ editor: event.target.checked })} /> Partager le contexte éditeur avec les agents</span></label>
    <p className="muted small-copy">Donne accès au fichier actif, à la sélection et aux buffers ouverts, y compris leurs modifications non enregistrées. Le client IA peut transmettre ces contenus à son fournisseur.</p>
    <label className="preference-field"><span><input type="checkbox" disabled={saving} checked={value.semantic} onChange={event => void onChange({ semantic: event.target.checked })} /> Autoriser la navigation sémantique des agents</span></label>
    <p className="muted small-copy">Permet de démarrer les serveurs de langage locaux pour lire symboles, définitions, références et diagnostics. Leur configuration reste celle de l’éditeur.</p>
    <p className="muted small-copy">Ces autorisations sont enregistrées uniquement pour ce projet.</p>
    {error ? <p role="alert">{error}</p> : null}
  </section>;
}
