import { useEffect, useRef, useState } from 'react';
import { getServerMetrics, probe, ProbeResult, ServerMetrics } from '../api';

type Sample = { t: number; queued: number; running: number };

const MAX_SAMPLES = 40;
const POLL_MS = 10_000;

function formatNumber(value: number | undefined, digits = 0): string {
  if (value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function Sparkline({ samples, field, color }: { samples: Sample[]; field: 'queued' | 'running'; color: string }) {
  const width = 220;
  const height = 56;
  if (samples.length < 2) {
    return <div className="sparkline-empty">collecting…</div>;
  }
  const max = Math.max(1, ...samples.map((sample) => sample[field]));
  const step = width / (MAX_SAMPLES - 1);
  const points = samples
    .map((sample, index) => {
      const x = width - (samples.length - 1 - index) * step;
      const y = height - (sample[field] / max) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.6" />
    </svg>
  );
}

export function ObservabilityPanel() {
  const [metrics, setMetrics] = useState<ServerMetrics | null>(null);
  const [health, setHealth] = useState<ProbeResult>('unknown');
  const [ready, setReady] = useState<ProbeResult>('unknown');
  const [samples, setSamples] = useState<Sample[]>([]);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const samplesRef = useRef<Sample[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [next, healthResult, readyResult] = await Promise.all([
          getServerMetrics(),
          probe('/health'),
          probe('/ready'),
        ]);
        if (cancelled) return;
        setMetrics(next);
        setHealth(healthResult);
        setReady(readyResult);
        setError('');
        setCheckedAt(Date.now());
        const sample: Sample = {
          t: Date.now(),
          queued: next['graphfinder_index_jobs{status="queued"}'] ?? 0,
          running: next['graphfinder_index_jobs{status="running"}'] ?? 0,
        };
        samplesRef.current = [...samplesRef.current, sample].slice(-MAX_SAMPLES);
        setSamples(samplesRef.current);
      } catch {
        if (!cancelled) setError('metrics endpoint unavailable');
      }
    }

    void load();
    const interval = window.setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const requests = metrics?.['graphfinder_http_requests_total'];
  const durationSum = metrics?.['graphfinder_http_request_duration_seconds_sum'];
  const avgLatencyMs = requests && durationSum ? (durationSum / requests) * 1000 : undefined;
  const chunks = metrics?.['graphfinder_chunks_total'];
  const embeddings = metrics?.['graphfinder_embeddings_total'];
  const coverage = chunks ? Math.round(((embeddings ?? 0) / chunks) * 100) : undefined;
  const avgJobSeconds = metrics?.['graphfinder_index_job_duration_seconds_avg'];

  const statCards: [string, string, string?][] = [
    ['HTTP requests', formatNumber(requests), 'since process start'],
    ['Avg latency', avgLatencyMs === undefined ? '—' : `${formatNumber(avgLatencyMs, 1)} ms`, 'per request'],
    ['Avg job duration', avgJobSeconds === undefined ? '—' : `${formatNumber(avgJobSeconds, 1)} s`, 'completed jobs'],
    ['Indexed chunks', formatNumber(chunks), `${formatNumber(embeddings)} embeddings`],
    ['Embedding coverage', coverage === undefined ? '—' : `${coverage}%`, 'chunks with vectors'],
  ];

  const jobStatuses: [string, string][] = [
    ['queued', 'Queued'],
    ['running', 'Running'],
    ['failed', 'Failed'],
    ['completed', 'Completed'],
  ];

  return (
    <section className="observability">
      <div className="panel-heading">
        <h2>Server observability</h2>
        <span>{checkedAt ? `sampled ${new Date(checkedAt).toLocaleTimeString()} · every ${POLL_MS / 1000}s` : 'sampling…'}</span>
      </div>
      {error && <p className="operation-message">{error}</p>}

      <div className="signal-list observability-probes">
        <div className="signal-row">
          <i className={`signal ${health === 'ok' ? 'good' : health === 'fail' ? 'danger' : ''}`} />
          <div><strong>Liveness</strong><span>GET /health</span></div>
          <code>{health}</code>
        </div>
        <div className="signal-row">
          <i className={`signal ${ready === 'ok' ? 'good' : ready === 'fail' ? 'danger' : ''}`} />
          <div><strong>Readiness</strong><span>GET /ready · database check</span></div>
          <code>{ready}</code>
        </div>
        <div className="signal-row">
          <i className={`signal ${metrics ? 'good' : 'danger'}`} />
          <div><strong>Metrics exporter</strong><span>GET /metrics · prometheus text</span></div>
          <code>{metrics ? 'ok' : 'down'}</code>
        </div>
      </div>

      <section className="overview-stat-grid observability-stats">
        {statCards.map(([label, value, hint]) => (
          <article className="overview-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            {hint && <em>{hint}</em>}
          </article>
        ))}
      </section>

      <section className="overview-chart-grid">
        <article className="overview-panel large-panel">
          <div className="panel-heading compact-heading"><h2>Job pressure · last {MAX_SAMPLES} samples</h2><span>queued vs running</span></div>
          <div className="sparkline-grid">
            <div>
              <span className="cell-dim">queued</span>
              <Sparkline samples={samples} field="queued" color="var(--warning)" />
            </div>
            <div>
              <span className="cell-dim">running</span>
              <Sparkline samples={samples} field="running" color="var(--accent)" />
            </div>
          </div>
        </article>
        <article className="overview-panel">
          <div className="panel-heading compact-heading"><h2>Jobs by status</h2><span>all projects</span></div>
          <div className="status-bars">
            {jobStatuses.map(([status, label]) => {
              const count = metrics?.[`graphfinder_index_jobs{status="${status}"}`] ?? 0;
              const total = jobStatuses.reduce((sum, [key]) => sum + (metrics?.[`graphfinder_index_jobs{status="${key}"}`] ?? 0), 0);
              const width = total ? (count / total) * 100 : 0;
              const fillClass = status === 'completed' ? 'succeeded' : status;
              return (
                <div className="status-bar-row" key={status}>
                  <span>{label}</span>
                  <div className="status-track"><i className={`status-fill ${fillClass}`} style={{ width: `${width}%` }} /></div>
                  <strong>{formatNumber(count)}</strong>
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </section>
  );
}
