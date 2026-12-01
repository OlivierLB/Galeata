import { useEffect, useState } from 'react';
import { desktop, request } from '../api.ts';
import { LanguageDomain, useLocale } from '../i18n/react.tsx';
import { t, renderMessage, type DisplayMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import ModalDialog from './ModalDialog.tsx';
import { Select } from './ui/Controls.tsx';

export interface ResourceSnapshot {
  rssBytes: number; cpuPercent: number | null; processCount: number; partial: boolean;
  gpuVramBytes: number | null; gpuEnginePercent: number | null;
  processes: { pid: number; name: string; rssBytes: number; cpuPercent: number | null }[];
}
interface Rendering { mode: string; softwareActive: boolean; restartRequired: boolean }

export default function ResourcesPanel({ onClose }: { onClose: () => void }) {
  const locale = useLocale('general');
  const [snapshot, setSnapshot] = useState<ResourceSnapshot | null>(null);
  const [samples, setSamples] = useState<number[]>([]);
  const [error, setError] = useState<DisplayMessage>('');
  const [renderingError, setRenderingError] = useState<DisplayMessage>('');
  const [rendering, setRendering] = useState<Rendering | null>(null);
  const [saving, setSaving] = useState(false);
  const [paused, setPaused] = useState(document.hidden);
  useEffect(() => {
    if (!desktop) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let loading = false;
    const poll = async () => {
      clearTimeout(timer);
      if (disposed || document.hidden || loading) return;
      loading = true;
      try {
        const value = await request<ResourceSnapshot>('resources.snapshot');
        if (!disposed) { setSnapshot(value); setSamples(previous => [...previous.slice(-29), value.rssBytes]); setError(''); }
      } catch (reason) { if (!disposed) setError(errorMessage(reason)); }
      finally { loading = false; if (!disposed && !document.hidden) timer = setTimeout(() => void poll(), 2000); }
    };
    const visibility = () => { setPaused(document.hidden); clearTimeout(timer); if (!document.hidden) void poll(); };
    document.addEventListener('visibilitychange', visibility);
    void poll();
    void request<Rendering>('resources.rendering').then(value => { if (!disposed) setRendering(value); })
      .catch(reason => { if (!disposed) setRenderingError(errorMessage(reason)); });
    return () => { disposed = true; clearTimeout(timer); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  const number = (value: number | null | undefined, suffix: string, divisor = 1) => value == null
    ? t('general', 'resourceUnavailable')
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value / divisor)} ${suffix}`;
  const memory = (value: number | null | undefined) => number(value, 'MiB', 1024 * 1024);
  async function changeMode(mode: string) {
    setSaving(true); setRenderingError('');
    try { setRendering(await request<Rendering>('resources.rendering', { mode })); }
    catch (reason) { setRenderingError(errorMessage(reason)); }
    finally { setSaving(false); }
  }
  return <LanguageDomain domain="general"><ModalDialog title={t('general', 'resourceTitle')} closeLabel={t('general', 'resourceClose')} className="resources-panel" onClose={onClose}>
    <p className="muted small-copy">{t('general', 'resourceScope')}</p>
    {!desktop ? <p role="status">{t('general', 'resourcePreview')}</p> : <>
      <p className="muted small-copy" role="status">{paused ? t('general', 'resourcePaused') : error ? t('general', 'resourceStale') : t('general', 'resourceRefresh')}</p>
      {error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null}
      <dl className="resource-summary">
        <div><dt>{t('general', 'resourceRam')}</dt><dd>{memory(snapshot?.rssBytes)}</dd></div>
        <div><dt>{t('general', 'resourceCpu')}</dt><dd>{number(snapshot?.cpuPercent, '%')}</dd></div>
        <div><dt>{t('general', 'resourceVram')}</dt><dd>{memory(snapshot?.gpuVramBytes)}</dd></div>
        <div><dt>{t('general', 'resourceGpu')}</dt><dd>{number(snapshot?.gpuEnginePercent, '%')}</dd></div>
      </dl>
      {samples.length > 1 ? <div className="resource-chart" role="img" aria-label={t('general', 'resourceHistory')}>
        {samples.map((sample, index) => <span key={index} style={{ height: `${Math.max(2, sample / Math.max(...samples, 1) * 100)}%` }} title={memory(sample)} />)}
      </div> : null}
      <p className="muted small-copy">{t('general', 'resourceAccounting')}</p>
      <p className="muted small-copy">{t('general', 'resourceGpuHelp')}</p>
      {snapshot?.partial ? <p role="status">{t('general', 'resourcePartial')}</p> : null}
      {snapshot ? <details className="resource-processes"><summary>{t('general', 'resourceProcesses', { count: snapshot.processCount })}</summary>
        <div className="resource-table-scroll"><table><thead><tr><th>{t('general', 'resourceProcess')}</th><th>{t('general', 'resourcePid')}</th><th>{t('general', 'resourceRam')}</th><th>{t('general', 'resourceCpu')}</th></tr></thead>
          <tbody>{snapshot.processes.map(process => <tr key={process.pid}><td>{process.name}</td><td>{process.pid}</td><td>{memory(process.rssBytes)}</td><td>{number(process.cpuPercent, '%')}</td></tr>)}</tbody>
        </table></div>
      </details> : null}
      <section className="preference-section">
        <label htmlFor="resource-rendering">{t('general', 'resourceRendering')}</label>
        <Select id="resource-rendering" value={rendering?.mode ?? 'auto'} disabled={!rendering || saving} onChange={event => void changeMode(event.target.value)}>
          <option value="auto">{t('general', 'resourceAutomatic')}</option>
          <option value="hardware">{t('general', 'resourceHardware')}</option>
          <option value="software">{t('general', 'resourceSoftware')}</option>
        </Select>
        <p className="muted small-copy">{t('general', 'resourceRenderingHelp')}</p>
        {rendering ? <p role="status">{rendering.restartRequired ? t('general', 'resourceRestart') : rendering.softwareActive ? t('general', 'resourceSoftwareActive') : t('general', 'resourceHardwareActive')}</p> : null}
        {renderingError ? <p role="alert" className="inline-error">{renderMessage(renderingError)}</p> : null}
      </section>
    </>}
  </ModalDialog></LanguageDomain>;
}
