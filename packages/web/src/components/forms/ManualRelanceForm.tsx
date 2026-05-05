'use client';

import { useState } from 'react';
import { sendManualRelance } from '../../actions/manual-relance';

const VARIABLES = ['{{nom_client}}', '{{numero_cotation}}', '{{libelle_cotation}}', '{{date_transmission}}', '{{type_transport}}', '{{numero_relance}}'];

type Template = {
  type_transport: string;
  numero_relance: number;
  sujet: string;
  corps_html: string;
};

interface Props {
  cotationId: string;
  defaultSubject: string;
  defaultBody: string;
  templates: Template[];
  typeTransport: string;
  nextRelance: number;
  codeClient: string;
  numeroCotation: string;
  dateTransmission: string;
  libelleCotation: string;
}

export default function ManualRelanceForm({
  cotationId,
  defaultSubject,
  defaultBody,
  templates,
  typeTransport,
  nextRelance,
  codeClient,
  numeroCotation,
  dateTransmission,
  libelleCotation,
}: Props) {
  const [sujet, setSujet] = useState(defaultSubject);
  const [corps, setCorps] = useState(defaultBody);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; error?: string } | null>(null);

  function substituteVars(text: string): string {
    return text
      .replace(/\{\{nom_client\}\}/g, codeClient)
      .replace(/\{\{numero_cotation\}\}/g, numeroCotation)
      .replace(/\{\{libelle_cotation\}\}/g, libelleCotation)
      .replace(/\{\{date_transmission\}\}/g, dateTransmission)
      .replace(/\{\{type_transport\}\}/g, typeTransport)
      .replace(/\{\{numero_relance\}\}/g, String(nextRelance));
  }

  function loadTemplate(tpl: Template) {
    setSujet(substituteVars(tpl.sujet));
    setCorps(substituteVars(tpl.corps_html));
  }

  function insertVariable(v: string) {
    setCorps(prev => prev + v);
  }

  async function handleSend() {
    setPending(true);
    setResult(null);
    const res = await sendManualRelance(cotationId, sujet, corps);
    setResult(res.error ? { error: res.error } : { success: true });
    setPending(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Sélecteur de template */}
      {templates.length > 0 && (
        <div>
          <label className="label">Charger un template</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {templates.map((t, i) => (
              <button
                key={i}
                type="button"
                onClick={() => loadTemplate(t)}
                style={{
                  padding: '4px 12px', borderRadius: 99,
                  background: t.type_transport === typeTransport && t.numero_relance === nextRelance
                    ? '#2563eb' : '#f1f5f9',
                  color: t.type_transport === typeTransport && t.numero_relance === nextRelance
                    ? '#fff' : '#475569',
                  border: 'none', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer',
                }}
              >
                {t.type_transport} — Relance {t.numero_relance}
              </button>
            ))}
          </div>
        </div>
      )}

      {templates.length === 0 && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fef9c3', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.8125rem' }}>
          Aucun template configuré. Allez dans <strong>Transports &amp; Templates</strong> pour en créer un.
        </div>
      )}

      {/* Sujet */}
      <div>
        <label className="label" htmlFor="sujet">Sujet</label>
        <input
          id="sujet"
          className="field"
          value={sujet}
          onChange={e => setSujet(e.target.value)}
          style={{ width: '100%' }}
        />
      </div>

      {/* Variables */}
      <div>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
          Insérer une variable
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {VARIABLES.map(v => (
            <button
              key={v}
              type="button"
              onClick={() => insertVariable(v)}
              style={{
                padding: '3px 10px', borderRadius: 99,
                background: '#eff6ff', border: '1px solid #bfdbfe',
                color: '#1d4ed8', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer',
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Corps HTML */}
      <div>
        <label className="label" htmlFor="corps">Corps du mail (HTML)</label>
        <textarea
          id="corps"
          value={corps}
          onChange={e => setCorps(e.target.value)}
          rows={8}
          style={{
            width: '100%', padding: '10px 12px', borderRadius: 8,
            border: '1px solid #e2e8f0', fontSize: '0.875rem',
            fontFamily: 'monospace', resize: 'vertical', outline: 'none',
            color: '#1e293b', lineHeight: 1.6,
          }}
        />
      </div>

      {/* Aperçu */}
      <details style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
        <summary style={{ padding: '8px 14px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, color: 'var(--gray-600)', background: '#f8fafc' }}>
          Aperçu du mail
        </summary>
        <div style={{ padding: 16, borderTop: '1px solid #e2e8f0' }} dangerouslySetInnerHTML={{ __html: corps }} />
      </details>

      {/* Feedback */}
      {result?.error && (
        <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.875rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {result.error}
        </div>
      )}
      {result?.success && (
        <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#16a34a', fontSize: '0.875rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          Email envoyé avec succès.
        </div>
      )}

      {/* Bouton envoi */}
      <button
        type="button"
        onClick={handleSend}
        disabled={pending || !sujet.trim() || !corps.trim()}
        className="btn btn-primary"
        style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
      >
        {pending ? (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 0.8s linear infinite' }}>
              <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
            Envoi en cours…
          </>
        ) : (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            Envoyer la relance
          </>
        )}
      </button>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
