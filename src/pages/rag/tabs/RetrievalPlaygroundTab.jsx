import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteDocumentChunk,
  getDocumentChunks,
  runRetrievalPlayground,
  updateDocumentChunk,
} from '../../../services/ragAdminService';
import EmptyState from '../components/EmptyState';

function RetrievalPlaygroundTab({ refreshKey, showToast }) {
  const [activeView, setActiveView] = useState('playground');

  // Playground state
  const [query, setQuery] = useState('');
  const [topK, setTopK] = useState(5);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.05);
  const [rrfK, setRrfK] = useState(20);
  const [rrfFinalK, setRrfFinalK] = useState(20);
  const [enableRerank, setEnableRerank] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);

  // Chunk inspector state
  const [chunks, setChunks] = useState([]);
  const [chunksLoading, setChunksLoading] = useState(false);
  const [chunkSearch, setChunkSearch] = useState('');
  const [editingChunkId, setEditingChunkId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [savingChunk, setSavingChunk] = useState(false);

  const loadChunks = useCallback(async () => {
    setChunksLoading(true);
    try {
      const { response, data } = await getDocumentChunks({ limit: 200, offset: 0 });
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to load chunks', 'error');
        return;
      }
      setChunks(Array.isArray(data?.data) ? data.data : []);
    } catch {
      showToast('Failed to load chunks', 'error');
    } finally {
      setChunksLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (activeView === 'chunks') {
      loadChunks();
    }
  }, [activeView, refreshKey, loadChunks]);

  const handleRunPlayground = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      showToast('Please enter a query to test', 'error');
      return;
    }
    setRunning(true);
    try {
      const { response, data } = await runRetrievalPlayground({
        query: query.trim(),
        top_k: Number(topK),
        rrf_k: Number(rrfK),
        rrf_final_k: Number(rrfFinalK),
        similarity_threshold: Number(similarityThreshold),
        enable_rerank: enableRerank,
      });
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Playground request failed', 'error');
        return;
      }
      setResult(data?.data || null);
    } catch {
      showToast('Failed to run retrieval playground', 'error');
    } finally {
      setRunning(false);
    }
  };

  const startEditChunk = (chunk) => {
    setEditingChunkId(chunk.id);
    setEditTitle(chunk.title || '');
    setEditContent(chunk.content || '');
  };

  const handleSaveChunk = async (chunkId) => {
    if (!editContent.trim()) {
      showToast('Chunk content cannot be empty', 'error');
      return;
    }
    setSavingChunk(true);
    try {
      const { response, data } = await updateDocumentChunk(chunkId, {
        title: editTitle.trim() || undefined,
        content: editContent,
      });
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to update chunk', 'error');
        return;
      }
      const updated = data?.data;
      setChunks((prev) => prev.map((c) => (c.id === chunkId ? updated : c)));
      setEditingChunkId(null);
      showToast('Chunk updated and re-embedded', 'success');
    } catch {
      showToast('Failed to update chunk', 'error');
    } finally {
      setSavingChunk(false);
    }
  };

  const handleDeleteChunk = async (chunkId) => {
    try {
      const { response, data } = await deleteDocumentChunk(chunkId);
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to delete chunk', 'error');
        return;
      }
      setChunks((prev) => prev.filter((c) => c.id !== chunkId));
      showToast('Chunk deleted', 'success');
    } catch {
      showToast('Failed to delete chunk', 'error');
    }
  };

  const filteredChunks = useMemo(() => {
    const q = chunkSearch.trim().toLowerCase();
    if (!q) return chunks;
    return chunks.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.content || '').toLowerCase().includes(q)
    );
  }, [chunks, chunkSearch]);

  return (
    <div className="rag-tab-content">
      <div className="rag-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: '#0f172a' }}>Retrieval &amp; RAG Playground</h3>
          <p className="rag-muted" style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
            Test live queries, tune retrieval parameters, inspect formatted prompts, and edit indexed chunks.
          </p>
        </div>
        <div className="rag-category-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'playground'}
            className={`rag-category-tab ${activeView === 'playground' ? 'rag-category-tab--active' : ''}`}
            onClick={() => setActiveView('playground')}
          >
            🧪 Live Test Playground
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'chunks'}
            className={`rag-category-tab ${activeView === 'chunks' ? 'rag-category-tab--active' : ''}`}
            onClick={() => setActiveView('chunks')}
          >
            🧩 Chunk Inspector
          </button>
        </div>
      </div>

      {activeView === 'playground' ? (
        <div style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
          <form onSubmit={handleRunPlayground} className="rag-card" style={{ padding: '16px', display: 'grid', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="rag-input"
                style={{ flex: 1, minWidth: '240px' }}
                placeholder="Ask a test question (e.g. What are your pricing plans for web development?)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="submit"
                disabled={running}
                style={{
                  background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '0 20px',
                  height: '40px',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: running ? 'not-allowed' : 'pointer',
                  opacity: running ? 0.7 : 1,
                }}
              >
                {running ? 'Running...' : 'Run Retrieval'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', alignItems: 'end' }}>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.85rem' }}>
                <span>Top K ({topK})</span>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.85rem' }}>
                <span>Similarity Threshold ({similarityThreshold.toFixed(2)})</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={similarityThreshold}
                  onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.85rem' }}>
                <span>RRF K</span>
                <input
                  type="number"
                  className="rag-input"
                  min={5}
                  max={100}
                  value={rrfK}
                  onChange={(e) => setRrfK(Number(e.target.value))}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.85rem' }}>
                <span>RRF Final K</span>
                <input
                  type="number"
                  className="rag-input"
                  min={5}
                  max={100}
                  value={rrfFinalK}
                  onChange={(e) => setRrfFinalK(Number(e.target.value))}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={enableRerank}
                  onChange={(e) => setEnableRerank(e.target.checked)}
                />
                <span>Enable Reranker</span>
              </label>
            </div>
          </form>

          {result ? (
            <div style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '0.9rem' }}>
                  <span><strong>Candidates:</strong> {result.candidates_count}</span>
                  <span><strong>Returned:</strong> {result.passages?.length || 0}</span>
                  <span><strong>Latency:</strong> {result.latency_ms} ms</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrompt((v) => !v)}
                  style={{
                    background: '#fff',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    padding: '6px 14px',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  {showPrompt ? 'Hide Formatted Prompt' : 'View Formatted Prompt'}
                </button>
              </div>

              {showPrompt && (
                <pre
                  className="rag-card"
                  style={{
                    padding: '14px',
                    whiteSpace: 'pre-wrap',
                    fontSize: '0.82rem',
                    maxHeight: '320px',
                    overflow: 'auto',
                  }}
                >
                  {result.formatted_prompt}
                </pre>
              )}

              {!result.passages?.length ? (
                <EmptyState
                  title="No passages returned"
                  description="Try lowering the similarity threshold or rephrasing your query."
                />
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {result.passages.map((p, idx) => (
                    <div key={p.id} className="rag-card" style={{ padding: '14px', opacity: p.passed_threshold ? 1 : 0.65 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        <strong>#{idx + 1} {p.title}</strong>
                        <div style={{ display: 'flex', gap: '8px', fontSize: '0.8rem' }}>
                          {p.rrf_score != null && (
                            <span className="rag-badge">RRF: {Number(p.rrf_score).toFixed(4)}</span>
                          )}
                          {p.rerank_score != null && (
                            <span className="rag-badge">Rerank: {Number(p.rerank_score).toFixed(4)}</span>
                          )}
                          <span className={`rag-badge ${p.passed_threshold ? 'rag-badge-success' : 'rag-badge-warning'}`}>
                            {p.passed_threshold ? 'Passed' : 'Below Threshold'}
                          </span>
                        </div>
                      </div>
                      <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>{p.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="Ready to test retrieval"
              description="Enter a query above and click Run Retrieval to inspect chunks, scores, and the final prompt."
            />
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="rag-input"
              style={{ flex: 1, minWidth: '220px' }}
              placeholder="Filter chunks by title or content..."
              value={chunkSearch}
              onChange={(e) => setChunkSearch(e.target.value)}
            />
            <button
              type="button"
              onClick={loadChunks}
              disabled={chunksLoading}
              style={{
                background: '#fff',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0 16px',
                height: '38px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: chunksLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {chunksLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {chunksLoading ? (
            <p className="rag-muted">Loading chunks...</p>
          ) : !filteredChunks.length ? (
            <EmptyState title="No chunks found" description="Upload a document or adjust your search filter." />
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredChunks.map((chunk) => (
                <div key={chunk.id} className="rag-card" style={{ padding: '14px' }}>
                  {editingChunkId === chunk.id ? (
                    <div style={{ display: 'grid', gap: '10px' }}>
                      <input
                        type="text"
                        className="rag-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Chunk title"
                      />
                      <textarea
                        className="rag-input"
                        rows={5}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          disabled={savingChunk}
                          onClick={() => handleSaveChunk(chunk.id)}
                          style={{
                            background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '7px 14px',
                            fontWeight: 600,
                            fontSize: '0.84rem',
                            cursor: savingChunk ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {savingChunk ? 'Saving & Re-embedding...' : 'Save & Re-embed'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChunkId(null)}
                          style={{
                            background: '#fff',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            padding: '7px 14px',
                            fontWeight: 600,
                            fontSize: '0.84rem',
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        <strong>{chunk.title}</strong>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => startEditChunk(chunk)}
                            style={{
                              background: '#fff',
                              color: '#334155',
                              border: '1px solid #cbd5e1',
                              borderRadius: '8px',
                              padding: '5px 12px',
                              fontWeight: 600,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChunk(chunk.id)}
                            style={{
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              borderRadius: '8px',
                              padding: '5px 12px',
                              fontWeight: 600,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.88rem' }}>{chunk.content}</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default RetrievalPlaygroundTab;
