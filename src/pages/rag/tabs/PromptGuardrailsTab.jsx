import { useCallback, useEffect, useState } from 'react';
import {
  activatePromptVersion,
  createPromptVersion,
  getGuardrailsConfig,
  getPromptVersions,
  updateGuardrailsConfig,
  updatePromptABTraffic,
} from '../../../services/ragAdminService';
import EmptyState from '../components/EmptyState';

const primaryBtnStyle = {
  background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  padding: '8px 16px',
  fontWeight: 600,
  fontSize: '0.85rem',
  cursor: 'pointer',
};

const secondaryBtnStyle = {
  background: '#fff',
  color: '#334155',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  padding: '6px 14px',
  fontWeight: 600,
  fontSize: '0.84rem',
  cursor: 'pointer',
};

function PromptGuardrailsTab({ refreshKey, showToast }) {
  const [activeView, setActiveView] = useState('prompts');

  // Prompt versioning state
  const [versions, setVersions] = useState([]);
  const [loadingPrompts, setLoadingPrompts] = useState(false);
  const [name, setName] = useState('');
  const [personaTone, setPersonaTone] = useState('professional');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [abPercent, setAbPercent] = useState(0);
  const [notes, setNotes] = useState('');
  const [activateNow, setActivateNow] = useState(true);
  const [creating, setCreating] = useState(false);

  // Guardrails state
  const [guardrails, setGuardrails] = useState({
    blocked_topics: [],
    competitor_rules: '',
    pii_masking_enabled: true,
    fallback_strictness: 'balanced',
    escalation_message: '',
  });
  const [topicInput, setTopicInput] = useState('');
  const [loadingGuardrails, setLoadingGuardrails] = useState(false);
  const [savingGuardrails, setSavingGuardrails] = useState(false);

  const loadVersions = useCallback(async () => {
    setLoadingPrompts(true);
    try {
      const { response, data } = await getPromptVersions();
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to load prompt versions', 'error');
        return;
      }
      setVersions(Array.isArray(data?.data) ? data.data : []);
    } catch {
      showToast('Failed to load prompt versions', 'error');
    } finally {
      setLoadingPrompts(false);
    }
  }, [showToast]);

  const loadGuardrails = useCallback(async () => {
    setLoadingGuardrails(true);
    try {
      const { response, data } = await getGuardrailsConfig();
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to load guardrails', 'error');
        return;
      }
      if (data?.data) {
        setGuardrails(data.data);
      }
    } catch {
      showToast('Failed to load guardrails', 'error');
    } finally {
      setLoadingGuardrails(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (activeView === 'prompts') {
      loadVersions();
    } else {
      loadGuardrails();
    }
  }, [activeView, refreshKey, loadVersions, loadGuardrails]);

  const handleCloneVersion = (v) => {
    setName(`${v.name} (Copy)`);
    setPersonaTone(v.persona_tone || 'professional');
    setSystemPrompt(v.system_prompt || '');
    setAbPercent(0);
    setNotes(`Cloned from v${v.version_number}`);
    setActivateNow(false);
    showToast(`Loaded v${v.version_number} into editor`, 'success');
  };

  const handleCreateVersion = async (e) => {
    e.preventDefault();
    if (!name.trim() || !systemPrompt.trim()) {
      showToast('Name and System Prompt are required', 'error');
      return;
    }
    setCreating(true);
    try {
      const { response, data } = await createPromptVersion({
        name: name.trim(),
        system_prompt: systemPrompt.trim(),
        persona_tone: personaTone,
        ab_traffic_percent: Number(abPercent),
        notes: notes.trim() || null,
        activate: activateNow,
      });
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to create prompt version', 'error');
        return;
      }
      showToast('Prompt version created', 'success');
      setName('');
      setSystemPrompt('');
      setNotes('');
      loadVersions();
    } catch {
      showToast('Failed to create prompt version', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleActivate = async (versionId) => {
    try {
      const { response, data } = await activatePromptVersion(versionId);
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to activate version', 'error');
        return;
      }
      showToast(data?.message || 'Activated prompt version', 'success');
      loadVersions();
    } catch {
      showToast('Failed to activate prompt version', 'error');
    }
  };

  const handleABChange = async (versionId, newPercent) => {
    try {
      const { response, data } = await updatePromptABTraffic(versionId, Number(newPercent));
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to update A/B traffic', 'error');
        return;
      }
      setVersions((prev) => prev.map((v) => (v.id === versionId ? data.data : v)));
      showToast('A/B traffic updated', 'success');
    } catch {
      showToast('Failed to update A/B traffic', 'error');
    }
  };

  const addBlockedTopic = () => {
    const t = topicInput.trim();
    if (!t) return;
    if (!guardrails.blocked_topics.includes(t)) {
      setGuardrails((prev) => ({ ...prev, blocked_topics: [...prev.blocked_topics, t] }));
    }
    setTopicInput('');
  };

  const removeBlockedTopic = (topic) => {
    setGuardrails((prev) => ({
      ...prev,
      blocked_topics: prev.blocked_topics.filter((t) => t !== topic),
    }));
  };

  const handleSaveGuardrails = async (e) => {
    e.preventDefault();
    setSavingGuardrails(true);
    try {
      const { response, data } = await updateGuardrailsConfig(guardrails);
      if (!response.ok) {
        showToast(data?.detail || data?.message || 'Failed to save guardrails', 'error');
        return;
      }
      if (data?.data) setGuardrails(data.data);
      showToast('Guardrails configuration saved', 'success');
    } catch {
      showToast('Failed to save guardrails', 'error');
    } finally {
      setSavingGuardrails(false);
    }
  };

  return (
    <div className="rag-tab-content">
      <div className="rag-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: '#0f172a' }}>Prompts, Persona &amp; Guardrails</h3>
          <p className="rag-muted" style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
            Version Jerry&apos;s system prompt, run A/B traffic splits, and configure safety guardrails.
          </p>
        </div>
        <div className="rag-category-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'prompts'}
            className={`rag-category-tab ${activeView === 'prompts' ? 'rag-category-tab--active' : ''}`}
            onClick={() => setActiveView('prompts')}
          >
            📝 System Prompt Versions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'guardrails'}
            className={`rag-category-tab ${activeView === 'guardrails' ? 'rag-category-tab--active' : ''}`}
            onClick={() => setActiveView('guardrails')}
          >
            🛡️ Guardrails &amp; Safety
          </button>
        </div>
      </div>

      {activeView === 'prompts' ? (
        <div style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
          <form onSubmit={handleCreateVersion} className="rag-card" style={{ padding: '16px', display: 'grid', gap: '12px' }}>
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '0.98rem' }}>Create New Prompt Version</h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                Controls Jerry&apos;s persona, tone, and business rules. RAG context &amp; output formatting stay safely in code.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <input
                type="text"
                className="rag-input"
                placeholder="Version name (e.g. Consultative Sales v2)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <select
                className="rag-input"
                value={personaTone}
                onChange={(e) => setPersonaTone(e.target.value)}
              >
                <option value="professional">Tone: Professional</option>
                <option value="friendly">Tone: Friendly &amp; Warm</option>
                <option value="consultative">Tone: Consultative Sales</option>
                <option value="concise">Tone: Concise &amp; Direct</option>
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
                <span>A/B Traffic %:</span>
                <input
                  type="number"
                  className="rag-input"
                  style={{ width: '80px' }}
                  min={0}
                  max={100}
                  value={abPercent}
                  onChange={(e) => setAbPercent(Number(e.target.value))}
                />
              </label>
            </div>

            <textarea
              className="rag-input"
              rows={4}
              placeholder="Enter Jerry's system prompt..."
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="rag-input"
                  style={{ minWidth: '240px' }}
                  placeholder="Changelog notes (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={activateNow}
                    onChange={(e) => setActivateNow(e.target.checked)}
                  />
                  <span>Activate immediately</span>
                </label>
              </div>
              <button type="submit" style={primaryBtnStyle} disabled={creating}>
                {creating ? 'Saving...' : 'Save Version'}
              </button>
            </div>
          </form>

          {loadingPrompts ? (
            <p className="rag-muted">Loading prompt versions...</p>
          ) : !versions.length ? (
            <EmptyState title="No prompt versions" description="Create your first system prompt version above." />
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {versions.map((v) => (
                <div key={v.id} className="rag-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong>v{v.version_number} — {v.name}</strong>
                      <span className="rag-badge">{v.persona_tone}</span>
                      {v.is_active && (
                        <span className="rag-badge rag-badge-success">Active</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
                        <span>A/B %:</span>
                        <input
                          type="number"
                          className="rag-input"
                          style={{ width: '68px', padding: '4px 8px' }}
                          min={0}
                          max={100}
                          defaultValue={v.ab_traffic_percent}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== v.ab_traffic_percent) {
                              handleABChange(v.id, val);
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        style={secondaryBtnStyle}
                        onClick={() => handleCloneVersion(v)}
                      >
                        Clone
                      </button>
                      {!v.is_active && (
                        <button
                          type="button"
                          style={secondaryBtnStyle}
                          onClick={() => handleActivate(v.id)}
                        >
                          Rollback / Activate
                        </button>
                      )}
                    </div>
                  </div>
                  <p style={{ margin: '0 0 6px 0', whiteSpace: 'pre-wrap', fontSize: '0.88rem', color: '#334155' }}>
                    {v.system_prompt}
                  </p>
                  {v.notes && (
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Notes: {v.notes}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : loadingGuardrails ? (
        <p className="rag-muted" style={{ marginTop: '16px' }}>Loading guardrails...</p>
      ) : (
        <form onSubmit={handleSaveGuardrails} className="rag-card" style={{ padding: '16px', display: 'grid', gap: '16px', marginTop: '16px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '6px' }}>
              Blocked Topics
            </label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input
                type="text"
                className="rag-input"
                style={{ flex: 1 }}
                placeholder="Add a blocked topic (e.g. politics, medical advice)"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBlockedTopic();
                  }
                }}
              />
              <button type="button" style={secondaryBtnStyle} onClick={addBlockedTopic}>
                Add
              </button>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(guardrails.blocked_topics || []).map((topic) => (
                <span
                  key={topic}
                  className="rag-badge"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {topic}
                  <button
                    type="button"
                    onClick={() => removeBlockedTopic(topic)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, padding: 0 }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '6px' }}>
              Competitor-Mention Rules
            </label>
            <textarea
              className="rag-input"
              rows={2}
              value={guardrails.competitor_rules}
              onChange={(e) => setGuardrails((prev) => ({ ...prev, competitor_rules: e.target.value }))}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', alignItems: 'center' }}>
            <label style={{ display: 'grid', gap: '4px', fontSize: '0.88rem' }}>
              <span style={{ fontWeight: 600 }}>Fallback Strictness</span>
              <select
                className="rag-input"
                value={guardrails.fallback_strictness}
                onChange={(e) => setGuardrails((prev) => ({ ...prev, fallback_strictness: e.target.value }))}
              >
                <option value="relaxed">Relaxed (allow general helpfulness)</option>
                <option value="balanced">Balanced (prefer KB, fallback on gaps)</option>
                <option value="strict">Strict (only verified KB facts)</option>
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', cursor: 'pointer', marginTop: '18px' }}>
              <input
                type="checkbox"
                checked={Boolean(guardrails.pii_masking_enabled)}
                onChange={(e) => setGuardrails((prev) => ({ ...prev, pii_masking_enabled: e.target.checked }))}
              />
              <span>Enable PII Masking / Redaction</span>
            </label>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '6px' }}>
              Default Escalation / Fallback Message
            </label>
            <textarea
              className="rag-input"
              rows={2}
              value={guardrails.escalation_message}
              onChange={(e) => setGuardrails((prev) => ({ ...prev, escalation_message: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" style={primaryBtnStyle} disabled={savingGuardrails}>
              {savingGuardrails ? 'Saving...' : 'Save Guardrails'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default PromptGuardrailsTab;
