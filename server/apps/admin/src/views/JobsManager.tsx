import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  cancelIndexJob,
  createIndexJob,
  IndexGeneration,
  IndexJob,
  IndexJobErrorDetails,
  listIndexGenerations,
  listIndexJobs,
  listProjects,
  listSources,
  Project,
  rollbackIndexGeneration,
  Session,
  Source,
  streamProjectEvents,
} from '../api';
import { getProjectHint, setProjectHint } from '../projectHint';
import { notify } from '../notifications';

function JobError({ job }: { job: IndexJob }) {
  if (!job.error) return null;
  const details: IndexJobErrorDetails | null | undefined = job.error_details;
  const causes = details?.likely_causes?.filter(Boolean) ?? [];
  const actions = details?.recommended_actions?.filter(Boolean) ?? [];
  if (!details?.summary) return <p className="job-error">{job.error}</p>;

  return (
    <div className="job-error-panel">
      <div className="job-error-heading">
        <strong>{details.category ?? 'indexing_error'}</strong>
        {details.target?.host && <span>{details.target.host}{details.target.repository ? ` · ${details.target.repository}` : ''}</span>}
      </div>
      <p>{details.summary}</p>
      {details.auth && (
        <div className="job-error-meta">
          <span>credential {details.auth.configured ? 'configured' : 'not configured'}</span>
          {details.auth.username && <span>username {details.auth.username}</span>}
          {details.auth.token_type && <span>{details.auth.token_type}</span>}
          {details.auth.token_had_surrounding_whitespace && <span>token whitespace detected</span>}
        </div>
      )}
      {causes.length > 0 && (
        <div className="job-error-section">
          <strong>Most likely causes</strong>
          <ul>{causes.map((cause) => <li key={cause}>{cause}</li>)}</ul>
        </div>
      )}
      {actions.length > 0 && (
        <div className="job-error-section">
          <strong>How to fix</strong>
          <ol>{actions.map((action) => <li key={action}>{action}</li>)}</ol>
        </div>
      )}
      <details className="job-error-technical">
        <summary>Technical git output</summary>
        <pre>{job.error}</pre>
      </details>
    </div>
  );
}

export function JobsManager({ session, projects, setProjects }: { session: Session; projects: Project[]; setProjects: (projects: Project[]) => void }) {
  const [projectId, setProjectId] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [sourceId, setSourceId] = useState('');
  const [jobs, setJobs] = useState<IndexJob[]>([]);
  const [generations, setGenerations] = useState<IndexGeneration[]>([]);
  const [rollbackTarget, setRollbackTarget] = useState<IndexGeneration | null>(null);
  const [rollbackConfirm, setRollbackConfirm] = useState('');
  const [rollbackReason, setRollbackReason] = useState('');
  const [diffTarget, setDiffTarget] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobQuery, setJobQuery] = useState('');
  const [jobPage, setJobPage] = useState(0);
  const [liveMode, setLiveMode] = useState<'sse' | 'poll'>('poll');
  const knownJobStates = useRef<Map<string, string> | null>(null);
  const hint = getProjectHint();
  const project = projects.find((item) => item.id === projectId) ?? projects.find((item) => item.id === hint) ?? projects[0];

  useEffect(() => {
    if (!project) return;
    setProjectId(project.id);
    listSources(session.token, project.id).then((items) => {
      setSources(items);
      setSourceId((current) => current || items[0]?.id || '');
    }).catch(() => setSources([]));
  }, [session.token, project?.id]);

  useEffect(() => {
    if (!project) return;
    let cancelled = false;
    let interval: number | undefined;
    const controller = new AbortController();
    knownJobStates.current = null;

    function ingestJobs(items: IndexJob[]) {
      if (cancelled) return;
      const known = knownJobStates.current;
      const next = new Map(items.map((job) => [job.id, job.status]));
      if (known !== null) {
        items.forEach((job) => {
          const previous = known.get(job.id);
          if (!previous || previous === job.status) return;
          if (job.status === 'succeeded') {
            notify({ kind: 'success', title: 'Index completed', body: `${project.slug} · job ${job.id.slice(0, 8)} finished`, view: 'jobs' });
          } else if (job.status === 'failed') {
            notify({ kind: 'danger', title: 'Index failed', body: `${project.slug} · job ${job.id.slice(0, 8)} needs review`, view: 'jobs' });
          } else if (job.status === 'cancelled') {
            notify({ kind: 'warning', title: 'Index cancelled', body: `${project.slug} · job ${job.id.slice(0, 8)}`, view: 'jobs' });
          }
        });
      }
      knownJobStates.current = next;
      setJobs(items);
    }

    async function load() {
      try {
        const [items, generationItems] = await Promise.all([
          listIndexJobs(session.token, project.id),
          listIndexGenerations(session.token, project.id),
        ]);
        if (!cancelled) {
          ingestJobs(items);
          setGenerations(generationItems);
        }
      } catch {
        if (!cancelled) setMessage('job polling failed');
      }
    }

    function startPolling() {
      if (cancelled || interval !== undefined) return;
      setLiveMode('poll');
      interval = window.setInterval(load, 2000);
    }

    void load();
    streamProjectEvents(
      session.token,
      project.id,
      (snapshot) => {
        if (!cancelled) {
          ingestJobs(snapshot.jobs);
          setGenerations(snapshot.generations);
        }
      },
      controller.signal,
    )
      .then(() => { if (!cancelled) startPolling(); })
      .catch(() => { if (!cancelled) startPolling(); });
    setLiveMode('sse');

    return () => {
      cancelled = true;
      controller.abort();
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [session.token, project?.id]);

  async function trigger(source?: string) {
    if (!project) return;
    try {
      await createIndexJob(session.token, project.id, source);
      setJobs(await listIndexJobs(session.token, project.id));
      setMessage('index job enqueued');
    } catch {
      setMessage('failed to enqueue index job');
    }
  }

  async function cancel(job: IndexJob) {
    if (!project) return;
    await cancelIndexJob(session.token, job.id).catch(() => undefined);
    setJobs(await listIndexJobs(session.token, project.id).catch(() => jobs));
  }

  async function refreshOperations() {
    if (!project) return;
    const [nextJobs, nextGenerations, nextProjects] = await Promise.all([
      listIndexJobs(session.token, project.id),
      listIndexGenerations(session.token, project.id),
      listProjects(session.token),
    ]);
    setJobs(nextJobs);
    setGenerations(nextGenerations);
    setProjects(nextProjects);
  }

  function beginRollback(generation: IndexGeneration) {
    setRollbackTarget(generation);
    setRollbackConfirm('');
    setRollbackReason('');
    setMessage('');
  }

  async function confirmRollback() {
    if (!project || !rollbackTarget) return;
    if (rollbackConfirm.trim() !== String(rollbackTarget.generation)) {
      setMessage('type the exact generation number to confirm rollback');
      return;
    }
    try {
      await rollbackIndexGeneration(session.token, project.id, rollbackTarget.generation, rollbackReason.trim() || undefined);
      setRollbackTarget(null);
      setRollbackConfirm('');
      setRollbackReason('');
      await refreshOperations();
      setMessage(`rolled back to generation ${rollbackTarget.generation}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'rollback failed');
    }
  }

  function duration(job: IndexJob) {
    if (!job.started_at) return 'not started';
    const end = job.finished_at ? Date.parse(job.finished_at) : Date.now();
    return `${Math.max(0, Math.round((end - Date.parse(job.started_at)) / 1000))}s`;
  }

  if (!project) return <p className="empty-state">Create a project before monitoring jobs.</p>;

  const jobStatuses = ['all', 'queued', 'running', 'succeeded', 'failed', 'cancelled'];
  const filteredJobs = jobs.filter((job) => {
    if (statusFilter !== 'all' && job.status !== statusFilter) return false;
    if (!jobQuery.trim()) return true;
    const needle = jobQuery.trim().toLowerCase();
    return `${job.id} ${job.status} ${job.current_stage ?? ''} ${job.error ?? ''}`.toLowerCase().includes(needle);
  });
  const jobsPageSize = 8;
  const jobPageCount = Math.max(1, Math.ceil(filteredJobs.length / jobsPageSize));
  const currentJobPage = Math.min(jobPage, jobPageCount - 1);
  const visibleJobs = filteredJobs.slice(currentJobPage * jobsPageSize, (currentJobPage + 1) * jobsPageSize);

  return (
    <section>
      <div className="panel-heading">
        <h2>Index jobs · {project.slug}</h2>
        <span>{liveMode === 'sse' ? 'live · sse' : 'live · 2s poll'}</span>
      </div>
      <div className="job-toolbar">
        <select value={project.id} onChange={(event) => { setProjectId(event.target.value); setProjectHint(event.target.value); }}>
          {projects.map((item) => <option key={item.id} value={item.id}>{item.slug}</option>)}
        </select>
        <select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
          {sources.map((source) => <option key={source.id} value={source.id}>{source.uri}</option>)}
        </select>
        <button onClick={() => trigger(sourceId || undefined)} disabled={!sourceId}>Trigger index</button>
      </div>
      <div className="job-filter">
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setJobPage(0); }} aria-label="Filter by status">
          {jobStatuses.map((jobStatus) => <option key={jobStatus} value={jobStatus}>{jobStatus === 'all' ? 'all statuses' : jobStatus}</option>)}
        </select>
        <input
          className="data-table-filter"
          placeholder={`Filter ${jobs.length} jobs…`}
          value={jobQuery}
          onChange={(event) => { setJobQuery(event.target.value); setJobPage(0); }}
          aria-label="Filter jobs"
        />
      </div>
      <div className="generation-block">
        <div className="panel-heading compact-heading"><h3>Index generations</h3><span>{generations.length} recorded</span></div>
        {generations.map((generation, index) => {
          const previous = generations[index + 1];
          const revisions = generation.source_revisions || {};
          const previousRevisions = previous?.source_revisions || {};
          const changedPaths = previous ? Object.keys(revisions).filter((path) => revisions[path] !== previousRevisions[path]) : [];
          const addedPaths = previous ? Object.keys(revisions).filter((path) => !(path in previousRevisions)) : [];
          const removedPaths = previous ? Object.keys(previousRevisions).filter((path) => !(path in revisions)) : [];
          return (
            <article className={`generation-row ${generation.is_active ? 'active' : ''}`} key={generation.generation}>
              <div>
                <strong>generation {generation.generation}</strong>
                <div className="job-meta">
                  <span>{generation.status}</span>
                  <span>{generation.embedding_model}</span>
                  <span>published {generation.published_at ? generation.published_at.slice(0, 10) : 'never'}</span>
                  <span>{Object.keys(revisions).length} source files</span>
                  {generation.is_active && <span>active</span>}
                </div>
                {generation.error && <p className="job-error">{generation.error}</p>}
                {previous && diffTarget === generation.generation && (
                  <ul className="generation-diff">
                    {changedPaths.map((path) => <li key={path}>~ {path}</li>)}
                    {addedPaths.map((path) => <li key={path}>+ {path}</li>)}
                    {removedPaths.map((path) => <li key={path}>- {path}</li>)}
                    {changedPaths.length + addedPaths.length + removedPaths.length === 0 && (
                      <li>no file changes vs generation {previous.generation}</li>
                    )}
                  </ul>
                )}
              </div>
              <div className="generation-actions">
                {previous && (
                  <button onClick={() => setDiffTarget(diffTarget === generation.generation ? null : generation.generation)}>
                    {diffTarget === generation.generation ? 'Hide diff' : `Diff vs gen ${previous.generation}`}
                  </button>
                )}
                {!generation.is_active && generation.status === 'archived' && (
                  <button className="danger-button" onClick={() => beginRollback(generation)}>Rollback</button>
                )}
              </div>
            </article>
          );
        })}
        {generations.length === 0 && <p className="empty-state">No generations recorded yet.</p>}
        {rollbackTarget && (
          <div className="rollback-confirm">
            <strong>Confirm rollback to generation {rollbackTarget.generation}</strong>
            <p>This switches the active search generation. Active indexing jobs must be cancelled first. Type <code>{rollbackTarget.generation}</code> to confirm.</p>
            <div className="rollback-actions">
              <input value={rollbackConfirm} onChange={(event) => setRollbackConfirm(event.target.value)} placeholder={`type ${rollbackTarget.generation}`} />
              <input value={rollbackReason} onChange={(event) => setRollbackReason(event.target.value)} placeholder="rollback reason for audit" />
              <button className="danger-button" onClick={confirmRollback} disabled={rollbackConfirm.trim() !== String(rollbackTarget.generation)}>Confirm rollback</button>
              <button onClick={() => setRollbackTarget(null)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
      <div className="job-list">
        {visibleJobs.map((job) => (
          <article className="job-row" key={job.id}>
            <div className="job-main">
              <div className="job-title">
                <strong>{job.status}</strong>
                <code>{job.id.slice(0, 8)}</code>
              </div>
              <div className="progress-track"><span style={{ width: `${job.progress_percent}%` }} /></div>
              <div className="job-meta">
                <span>{job.current_stage ?? 'waiting'}</span>
                <span>{job.progress_percent}%</span>
                <span>attempt {job.attempts}/{job.max_attempts}</span>
                <span>{duration(job)}</span>
                {job.generation && <span>gen {job.generation}</span>}
              </div>
              <JobError job={job} />
            </div>
            <div className="job-actions">
              {(job.status === 'queued' || job.status === 'running') && <button onClick={() => cancel(job)}>Cancel</button>}
              {(job.status === 'failed' || job.status === 'cancelled') && <button onClick={() => trigger(job.source_id ?? undefined)}>Retry</button>}
            </div>
          </article>
        ))}
        {filteredJobs.length === 0 && <p className="empty-state">{jobs.length === 0 ? 'No indexing jobs for this project.' : 'No jobs match the current filters.'}</p>}
      </div>
      {filteredJobs.length > jobsPageSize && (
        <div className="data-table-pager">
          <button disabled={currentJobPage === 0} onClick={() => setJobPage(currentJobPage - 1)}>← Prev</button>
          <span>page {currentJobPage + 1} of {jobPageCount} · {filteredJobs.length} jobs</span>
          <button disabled={currentJobPage >= jobPageCount - 1} onClick={() => setJobPage(currentJobPage + 1)}>Next →</button>
        </div>
      )}
      {message && <p className="operation-message">{message}</p>}
    </section>
  );
}
