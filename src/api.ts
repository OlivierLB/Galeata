import type { Activity, GitBranch, GitStatus, GitStash, Plan, Workspace } from './types.ts';
import { trackMascotRequest } from './mascot/requests.ts';
import { mascot } from './mascot/store.ts';

export const desktop = '__TAURI_INTERNALS__' in window;
let activeWorkspace: Workspace | null = null;
export function setActiveWorkspace(workspace: Workspace | null) {
  if (activeWorkspace?.id !== workspace?.id) mascot.clear();
  activeWorkspace = workspace;
}
export function getActiveWorkspace() {
  return activeWorkspace;
}

export async function request<T>(method: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!activeWorkspace) throw new Error('Ouvrez un dossier pour commencer');
  const workspaceId = activeWorkspace.id;
  return trackMascotRequest(method, args, async () => {
    if (!desktop) return previewRequest(method, args) as T;
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke<T>('request', { method, args, workspaceId });
  });
}
/** Opens a web link in the system browser (never inside the app window). */
export async function openExternal(url: string): Promise<void> {
  if (!desktop) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  await request('system.open_url', { url });
}
export async function openWorkspace(path?: string): Promise<Workspace | null> {
  if (!desktop) {
    setActiveWorkspace(previewWorkspace);
    return previewWorkspace;
  }
  if (!path) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
      title: 'Ouvrir un projet dans Galeata',
    });
    if (!selected || typeof selected !== 'string') return null;
    path = selected;
  }
  const { invoke } = await import('@tauri-apps/api/core');
  if (activeWorkspace) {
    await invoke('open_project_window', { path });
    return null;
  }
  const workspace = await invoke<Workspace>('open_workspace', { path });
  setActiveWorkspace(workspace);
  localStorage.setItem('galeata:last-workspace', workspace.root);
  return workspace;
}
export async function subscribe<T>(
  event: string,
  handler: (payload: T) => void,
): Promise<() => void> {
  if (!desktop) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  return listen<T>(event, ({ payload }) => handler(payload));
}

// Explicitly labelled browser preview. It never reads files, runs tools, or connects accounts.
export const previewWorkspace: Workspace = {
  id: 'preview',
  root: '/aperçu/galeata',
  name: 'Galeata',
};
const defaultPlan: Plan = {
  revision: 0,
  objective: 'Un espace clair pour développer avec vos agents.',
  steps: [
    {
      id: 'explore',
      title: 'Explorer le projet et poser les fondations',
      status: 'done',
      note: 'Exemple d’étape terminée par son auteur.',
      author: 'exemple',
      updatedAt: Date.now(),
    },
    {
      id: 'workspace',
      title: 'Construire l’espace de travail',
      status: 'in_progress',
      note: 'Fichiers, éditeur et plan réunis.',
      author: 'exemple',
      updatedAt: Date.now(),
    },
    {
      id: 'agents',
      title: 'Relier les agents au plan avec le MCP',
      status: 'pending',
      note: '',
      author: 'exemple',
      updatedAt: Date.now(),
    },
    {
      id: 'review',
      title: 'Vérifier les changements avant intégration',
      status: 'pending',
      note: '',
      author: 'exemple',
      updatedAt: Date.now(),
    },
  ],
};
const previewFiles: Record<string, string> = {
  'src/domain.ts': '// Exemple de déclaration dans un autre fichier.\n\n// Langages reconnus par l’éditeur.\nexport const languageExtensions: Record<string, string[]> = { ts: ["ts", "tsx"] };\n',
  'README.md':
    '# Galeata\n\nVotre code. Vos agents. Une vision claire.\n\nUn IDE local pour garder le fil de vos projets :\n\n- Un plan toujours visible\n- Des agents et leurs missions au même endroit\n- Des changements faciles à examiner\n- Le contexte pour reprendre là où vous en étiez\n\n## Commencer\n\nOuvrez un dossier dans l’application de bureau.\nLancez Codex ou Claude Code depuis le panneau Agents.\n\n> Vous consultez un aperçu de l’interface.\n> Aucun outil ni fichier local n’est connecté.\n',
  'src/main.tsx':
    'import React from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "./App";\n\n// Un espace pour le code et les idées.\ncreateRoot(document.getElementById("root")!).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>,\n);\n',
  'src/App.tsx':
    'export default function App() {\n  return (\n    <main>\n      <h1>Bienvenue dans Galeata</h1>\n      <p>Gardez le fil. Construisez la suite.</p>\n    </main>\n  );\n}\n',
  'src/styles.css':
    ':root {\n  --background: #10121b;\n  --accent: #bfa9f6;\n  --brand: #19254b;\n}\n',
  'package.json': '{\n  "name": "galeata",\n  "version": "0.1.0",\n  "private": true\n}\n',
  '.gitignore': 'node_modules/\ndist/\nsrc-tauri/target/\n',
  'src-tauri/Cargo.toml': '[package]\nname = "galeata"\nversion = "0.1.0"\nedition = "2021"\n',
};
// One example change, so the editable diff can be tried in the preview.
const previewGit: GitStatus = {
  branch: 'main',
  isRepo: true,
  files: [{ path: 'README.md', index: ' ', worktree: 'M' }],
  upstream: 'origin/main',
  ahead: 1,
  behind: 0,
};
let previewBranches: GitBranch[] = [
  { name: 'main', remote: false, current: true, upstream: 'origin/main', inWorktree: false },
  { name: 'feature/interface', remote: false, current: false, upstream: '', inWorktree: false },
  { name: 'origin/main', remote: true, current: false, upstream: '', inWorktree: false },
  { name: 'origin/feature/plan', remote: true, current: false, upstream: '', inWorktree: false },
];
let previewStashes: (GitStash & { files: GitStatus['files'] })[] = [];
let previewEvents: Activity[] = [];
let previewPlan: Plan;
try {
  previewPlan =
    JSON.parse(localStorage.getItem('galeata:preview-plan') ?? 'null') ??
    structuredClone(defaultPlan);
} catch {
  previewPlan = structuredClone(defaultPlan);
}
let previewChecks: Record<string, unknown> = (() => {
  try { const value = JSON.parse(localStorage.getItem('galeata:preview-checks') ?? '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch { return {}; }
})();
let previewSharing = { editor: false, semantic: false };
let previewEditorContext: Record<string, unknown> = {};
function previewRequest(method: string, args: Record<string, unknown>): unknown {
  switch (method) {
    case 'editor.sharing.get': return { ...previewSharing };
    case 'editor.sharing.set': previewSharing = { editor: args.editor === true, semantic: args.semantic === true }; previewEditorContext = {}; return { ...previewSharing };
    case 'editor.publish_context': if (!previewSharing.editor) throw new Error('Partage désactivé'); previewEditorContext = structuredClone(args.snapshot as Record<string, unknown>); return { published: true };
    case 'editor.get_context': {
      if (!previewSharing.editor) return { shared: false };
      const value = structuredClone(previewEditorContext) as { buffers?: Record<string, unknown>[]; selection?: Record<string, unknown> };
      if (args.includeContent !== true) { for (const buffer of value.buffers ?? []) delete buffer.content; if (value.selection) delete value.selection.text; }
      return { ...value, shared: true, preview: true };
    }

    case 'tools.config.list': return { entries: [
      { id: 'example-settings', name: args.provider === 'claude' ? 'settings.json' : 'config.toml', path: 'Exemple · configuration utilisateur', scope: 'Utilisateur', category: 'settings', editable: true, reason: '' },
      { id: 'example-skill', name: 'review', path: 'Exemple · skills/review/SKILL.md', scope: 'Projet', category: 'skills', editable: true, reason: '' },
      { id: 'example-plugin', name: 'plugin-skill', path: 'Exemple · plugin/skills/plugin-skill/SKILL.md', scope: 'Plugin installé', category: 'plugins', editable: false, reason: 'Fourni par un plugin.' },
    ], limited: false };
    case 'tools.config.read': return { content: args.id === 'example-settings' ? (args.provider === 'claude' ? '{\n  "hooks": {}\n}' : '# Configuration Codex\nmodel = "exemple"\n') : '# Instructions du skill\n\nExemple de contenu.', stamp: 'preview' };
    case 'tools.config.write': return { content: String(args.content), stamp: 'preview-saved' };
    case 'checks.catalog': {
      const definitions = [
        { id: 'preview:types', name: 'Types TypeScript', program: 'npm', args: ['run', 'check'], cwd: '', timeout: 600, origin: 'Exemple package.json', category: 'Analyse' },
        { id: 'preview:tests', name: 'Tests JavaScript', program: 'npm', args: ['test'], cwd: '', timeout: 600, origin: 'Exemple package.json', category: 'Tests' },
        { id: 'preview:rust', name: 'Tests Rust', program: 'cargo', args: ['test', '--locked'], cwd: 'src-tauri', timeout: 600, origin: 'Exemple Cargo.toml', category: 'Tests' },
      ];
      const custom = Array.isArray(previewChecks.custom) ? previewChecks.custom as typeof definitions : [];
      const merged = new Map([...definitions, ...custom].map(value => [value.id, value]));
      return { checks: [...merged.values()].map(definition => ({ definition, available: true })), configuration: structuredClone(previewChecks), scope: 'Exemples de contrôles, sans accès aux programmes locaux.' };
    }
    case 'checks.configure':
      previewChecks = structuredClone(args);
      localStorage.setItem('galeata:preview-checks', JSON.stringify(previewChecks));
      return null;
    case 'checks.status': return [];
    case 'checks.output': return '';
    case 'checks.start':
    case 'checks.cancel': throw new Error('L’exécution de contrôles nécessite l’application de bureau.');

    case 'workspace.list': {
      const prefix = args.path ? `${args.path}/` : '';
      const children = new Map<
        string,
        { name: string; path: string; directory: boolean; symlink: boolean }
      >();
      for (const path of Object.keys(previewFiles)) {
        if (!path.startsWith(prefix)) continue;
        const name = path.slice(prefix.length).split('/')[0];
        children.set(name, {
          name,
          path: `${prefix}${name}`,
          directory: path.slice(prefix.length).includes('/'),
          symlink: false,
        });
      }
      return {
        items: [...children.values()].sort(
          (a, b) => Number(b.directory) - Number(a.directory) || a.name.localeCompare(b.name),
        ),
        total: children.size,
        nextOffset: null,
      };
    }
    case 'workspace.read':
      return { content: previewFiles[String(args.path)] ?? '', stamp: 'preview' };
    case 'workspace.search_files':
    case 'workspace.search_text':
      return {
        items: Object.entries(previewFiles).flatMap(([path, content]) =>
          method.endsWith('files')
            ? path.toLowerCase().includes(String(args.query).toLowerCase())
              ? [{ path, line: 0, text: '' }]
              : []
            : content
                .split('\n')
                .flatMap((text, i) =>
                  text.includes(String(args.query)) ? [{ path, line: i + 1, text }] : [],
                ),
        ),
        nextOffset: null,
      };
    case 'git.status':
      return structuredClone(previewGit);
    case 'git.overview':
      return structuredClone({
        branches: previewBranches,
        stashes: previewStashes.map(({ files: _files, ...stash }) => stash),
        remotes: ['origin'],
      });
    case 'git.mutate': {
      // Demonstration only: these actions update in-memory examples, never local Git.
      const action = String(args.action);
      if (action === 'branch' || action === 'switch') {
        let name = String(args.name ?? '');
        if (
          action === 'branch' &&
          (!name || name.startsWith('-') || /[\s~^:?*\[\\]|\.\.|@\{/.test(name))
        )
          throw new Error('Nom de branche invalide');
        if (action === 'switch') {
          const selected = previewBranches.find(
            (branch) => branch.name === name && branch.remote === !!args.remote,
          );
          if (!selected) throw new Error('Branche inconnue');
          if (selected.remote) name = name.slice(name.indexOf('/') + 1);
        }
        if (
          action === 'branch' &&
          previewBranches.some((branch) => branch.name === name && !branch.remote)
        )
          throw new Error('Cette branche existe déjà');
        if (!previewBranches.some((branch) => branch.name === name && !branch.remote))
          previewBranches.push({
            name,
            remote: false,
            current: false,
            upstream: args.remote ? String(args.name) : '',
            inWorktree: false,
          });
        previewBranches = previewBranches.map((branch) => ({
          ...branch,
          current: !branch.remote && branch.name === name,
        }));
        previewGit.branch = name;
        previewGit.upstream = previewBranches.find((branch) => branch.current)?.upstream;
      } else if (action === 'stash') {
        if (!previewGit.files.length) throw new Error('Aucune modification à mettre de côté');
        previewStashes.unshift({
          id: '',
          oid: crypto.randomUUID(),
          message: `On ${previewGit.branch}: ${String(args.message || 'Modifications de démonstration')}`,
          files: structuredClone(previewGit.files),
        });
        previewGit.files = [];
      } else if (action === 'stashApply' || action === 'stashPop') {
        const stash = previewStashes.find((item) => item.oid === args.oid);
        if (!stash) throw new Error('Ce stash n’existe plus');
        if (previewGit.files.length)
          throw new Error('Mettez d’abord les modifications courantes de côté');
        previewGit.files = structuredClone(stash.files);
        if (action === 'stashPop') previewStashes = previewStashes.filter((item) => item !== stash);
      } else if (action === 'stage' || action === 'unstage') {
        previewGit.files = previewGit.files.map((file) =>
          file.path !== args.path
            ? file
            : {
                ...file,
                index: action === 'stage' ? 'M' : ' ',
                worktree: action === 'stage' ? ' ' : 'M',
              },
        );
      } else if (action === 'commit') {
        if (!previewGit.files.some((file) => file.index !== ' '))
          throw new Error('Aucun changement indexé');
        previewGit.files = previewGit.files.filter((file) => file.index === ' ');
        previewGit.ahead = (previewGit.ahead ?? 0) + 1;
      } else if (action === 'push') {
        if (args.remote) previewGit.upstream = `${args.remote}/${previewGit.branch}`;
        previewGit.ahead = 0;
      } else if (action === 'pull') previewGit.behind = 0;
      else if (action !== 'fetch' && action !== 'merge')
        throw new Error('Action indisponible dans l’aperçu');
      previewStashes = previewStashes.map((stash, index) => ({ ...stash, id: `stash@{${index}}` }));
      return structuredClone(previewGit);
    }
    case 'git.editor_diff': {
      const modified = previewFiles[String(args.path)] ?? '';
      const added = '- Un plan toujours visible';
      const line = modified.split('\n').indexOf(added) + 1;
      return { original: modified.replace(`${added}\n`, ''),
        patch: line ? `@@ -${Math.max(0, line - 1)},0 +${line},1 @@\n+${added}\n` : '' };
    }
    case 'git.diff': {
      const modified = previewFiles[String(args.path)] ?? '';
      return { original: modified.replace('- Un plan toujours visible\n', ''), modified };
    }
    case 'git.branches':
      return previewBranches.filter((branch) => !branch.remote).map((branch) => branch.name);
    case 'git.worktrees':
      return 'Aucun worktree connecté dans l’aperçu.';
    case 'plan.get':
      return args.conversationId ? JSON.parse(localStorage.getItem(`galeata:preview-plan:${String(args.conversationId)}`) ?? '{"objective":"","revision":0,"steps":[]}') : structuredClone(previewPlan);
    case 'plan.save':
    case 'plan.update_step': {
      const storageKey = args.conversationId ? `galeata:preview-plan:${String(args.conversationId)}` : 'galeata:preview-plan';
      let scopedPlan = previewPlan;
      if (args.conversationId) scopedPlan = JSON.parse(localStorage.getItem(storageKey) ?? '{"objective":"","revision":0,"steps":[]}');
      if (args.revision !== scopedPlan.revision)
        throw new Error('REVISION_CONFLICT : rechargez le plan');
      if (method === 'plan.save')
        scopedPlan = { ...(args.plan as Plan), revision: scopedPlan.revision + 1 };
      // A real status change: progress is tracked from now on (as in the app).
      else
        scopedPlan = {
          ...scopedPlan,
          tracked: undefined,
          proposedAt: undefined,
          revision: scopedPlan.revision + 1,
          steps: scopedPlan.steps.map((step) =>
            step.id === args.id
              ? {
                  ...step,
                  status: args.status as typeof step.status,
                  author: 'vous',
                  updatedAt: Date.now(),
                }
              : step,
          ),
        };
      localStorage.setItem(storageKey, JSON.stringify(scopedPlan));
      previewEvents = [
        {
          id: crypto.randomUUID(),
          kind: 'plan',
          author: 'vous',
          message: 'Plan de démonstration modifié',
          createdAt: Date.now(),
          data: {},
        },
        ...previewEvents,
      ];
      if (!args.conversationId) previewPlan = scopedPlan;
      return structuredClone(scopedPlan);
    }
    case 'activity.list':
      return args.conversationId ? previewEvents.filter(event => event.data.conversationId === args.conversationId) : previewEvents;
    case 'sessions.list':
      // Example sessions (preview only), to show how they are presented.
      return [
        {
          id: '6e46ad76-900c-41ed-b952-ccc2088beb8d',
          provider: 'claude',
          title: 'presentation-theme-shopify',
          named: true,
          description: 'Ajoute le header sticky et vérifie le menu mobile',
          branch: 'theme',
          path: '',
          modifiedAt: Date.now() - 2 * 3600 * 1000,
          summary: '',
        },
        {
          id: '01a20c96-648a-7f13-90e0-faebe8096c41',
          provider: 'codex',
          title: 'Galeata',
          named: true,
          description: 'Rends les panneaux redimensionnables à la souris',
          branch: null,
          path: '',
          modifiedAt: Date.now() - 26 * 3600 * 1000,
          summary: '',
        },
      ];
    case 'providers.list':
      return ['codex', 'claude'].map((id) => ({
        id,
        available: false,
        version: '',
        capabilities: [],
      }));
    case 'remote.connection':
    case 'preferences.get':
      return null;
    case 'preferences.save':
      return null;
    case 'mcp.config':
      return {
        socket: 'Disponible dans l’application de bureau',
        workspaceId: 'preview',
        bridge: 'galeata-mcp',
        tools: [],
      };
    default:
      throw new Error(
        'Cette action nécessite l’application de bureau. L’aperçu n’accède pas à votre machine.',
      );
  }
}

export async function startupProject(): Promise<string | null> {
  if (!desktop) return null;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string | null>('startup_project');
}
