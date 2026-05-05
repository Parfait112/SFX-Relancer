'use client';

const VARIABLES = [
  '{{nom_client}}',
  '{{numero_cotation}}',
  '{{libelle_cotation}}',
  '{{date_transmission}}',
  '{{type_transport}}',
  '{{numero_relance}}',
];

interface TemplateEditorProps {
  sujet: string;
  corpsHtml: string;
  onChange: (sujet: string, corpsHtml: string) => void;
}

export default function TemplateEditor({ sujet, corpsHtml, onChange }: TemplateEditorProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Variables */}
      <div style={{ padding: '12px 14px', borderRadius: '8px', background: 'var(--gray-50)', border: '1px solid var(--gray-200)' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Variables disponibles
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {VARIABLES.map((v) => (
            <code key={v} style={{
              padding: '2px 8px', borderRadius: '5px',
              background: 'var(--brand-50)', color: 'var(--brand-700)',
              border: '1px solid var(--brand-100)',
              fontSize: '0.75rem', fontFamily: 'monospace',
            }}>
              {v}
            </code>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="tpl-sujet">Sujet de l&apos;email</label>
        <input
          id="tpl-sujet"
          type="text"
          className="field"
          value={sujet}
          onChange={(e) => onChange(e.target.value, corpsHtml)}
          placeholder="Relance n°{{numero_relance}} — Cotation {{numero_cotation}}"
        />
      </div>

      <div>
        <label className="label" htmlFor="tpl-corps">Corps HTML</label>
        <textarea
          id="tpl-corps"
          className="field"
          value={corpsHtml}
          onChange={(e) => onChange(sujet, e.target.value)}
          rows={12}
          placeholder="<p>Bonjour {{nom_client}},</p>..."
        />
      </div>
    </div>
  );
}
