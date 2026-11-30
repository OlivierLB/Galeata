import { domains, messageReference, renderMessage, type DisplayMessage, type Domain, type MessageReference } from './index.ts';

/** Keeps the reference, rather than a translated snapshot, across asynchronous failures. */
export class LocalizedError extends Error {
  readonly reference: MessageReference;
  constructor(reference: MessageReference) {
    super(reference.fallback);
    this.name = 'LocalizedError';
    this.reference = reference;
    Object.defineProperty(this, 'message', { configurable: true, get: () => renderMessage(this.reference) });
  }
  toString() { return (this.reference.code ? `${this.reference.code}: ` : '') + this.message; }
}
export function domainForMethod(method: string): Domain {
  if (method.startsWith('git.')) return 'git';
  if (/^(agent|session)\./.test(method)) return 'agents';
  if (/^(language|editor|code)\./.test(method)) return 'editor';
  if (/^(checks|verification)\./.test(method)) return 'checks';
  if (/^(remote|tools|mcp)\./.test(method)) return 'integrations';
  if (/^(plan|activity)\./.test(method)) return 'plans';
  if (method.startsWith('workspace.')) return 'files';
  return 'general';
}
export function errorMessage(error: unknown, domain?: Domain): DisplayMessage {
  if (error instanceof LocalizedError) return domain ? { ...error.reference, localeDomain: domain } : error.reference;
  if (error && typeof error === 'object' && 'code' in error && 'key' in error && 'domain' in error && 'message' in error) {
    const value = error as { code: unknown; key: unknown; domain: unknown; message: unknown; params?: unknown; details?: unknown };
    if (typeof value.code === 'string' && typeof value.key === 'string' && domains.includes(value.domain as Domain) && typeof value.message === 'string') {
      const params = value.params && typeof value.params === 'object' ? Object.fromEntries(Object.entries(value.params).filter(([,v]) => typeof v === 'string' || typeof v === 'number')) : {};
      return { domain: value.domain as Domain, localeDomain: domain ?? value.domain as Domain, code: value.code, key: value.key,
        params, fallback: value.message, details: typeof value.details === 'string' ? value.details : undefined };
    }
  }
  return { ...messageReference('general', 'operationFailed'), localeDomain: domain ?? 'general',
    details: error instanceof Error ? error.message : String(error) };
}
export function localizedFailure(error: unknown, domain: Domain): LocalizedError {
  if (error instanceof LocalizedError) return error;
  const message = errorMessage(error, domain);
  return new LocalizedError(typeof message === 'string' ? { domain, key: '', fallback: message } : message);
}
export function agentErrorEvent(error: unknown) {
  const value = errorMessage(error, 'agents');
  return { type: 'error' as const, message: typeof value === 'string' ? value : value.fallback,
    messageRef: typeof value === 'string' ? undefined : value };
}
