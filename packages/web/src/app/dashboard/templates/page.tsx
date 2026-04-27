import { prisma } from '../../../lib/prisma';
import Link from 'next/link';

const TRANSPORT_COLOR: Record<string, { bg: string; color: string; border: string }> = {
  'Aérien':   { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  'Maritime': { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'Route':    { bg: '#fdf4ff', color: '#9333ea', border: '#e9d5ff' },
};

const RELANCE_LABEL = ['1ère relance', '2ème relance', '3ème relance'];

export default async function TemplatesPage() {
  const templates = await prisma.emailTemplate.findMany({
    orderBy: [{ type_transport: 'asc' }, { numero_relance: 'asc' }],
  });

  const grouped = templates.reduce<Record<string, typeof templates>>((acc, t) => {
    if (!acc[t.type_transport]) acc[t.type_transport] = [];
    acc[t.type_transport].push(t);
    return acc;
  }, {});

  return (
    <div style={{ maxWidth: '1100px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: '8px', background: '#f1f5f9', color: '#64748b', textDecoration: 'none' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
          </Link>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Templates email
            </h1>
            <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '2px' }}>
              {templates.length} template{templates.length !== 1 ? 's' : ''} configuré{templates.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <Link href="/dashboard/transport" style={{
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          padding: '8px 16px', borderRadius: '8px',
          background: '#0f172a', color: '#fff',
          textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Gérer les templates
        </Link>
      </div>

      {templates.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '64px', textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '14px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#94a3b8' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '8px' }}>Aucun template configuré</div>
          <div style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: '20px' }}>
            Créez vos premiers templates depuis la page Transports.
          </div>
          <Link href="/dashboard/transport" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', background: '#3b82f6', color: '#fff', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500 }}>
            Aller aux transports →
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {Object.entries(grouped).map(([type, tpls]) => {
            const style = TRANSPORT_COLOR[type] ?? { bg: '#f8fafc', color: '#475569', border: '#e2e8f0' };
            return (
              <div key={type} style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                {/* Transport header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ padding: '4px 12px', borderRadius: '99px', background: style.bg, color: style.color, border: `1px solid ${style.border}`, fontSize: '0.875rem', fontWeight: 600 }}>
                    {type}
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>
                    {tpls.length} template{tpls.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Templates grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px', padding: '16px 20px' }}>
                  {tpls.map((tpl) => (
                    <div key={tpl.id} style={{ borderRadius: '10px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                      {/* Card header */}
                      <div style={{ padding: '12px 14px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#334155' }}>
                          {RELANCE_LABEL[tpl.numero_relance - 1] ?? `Relance ${tpl.numero_relance}`}
                        </span>
                        <span style={{ width: 24, height: 24, borderRadius: '6px', background: style.bg, color: style.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>
                          {tpl.numero_relance}
                        </span>
                      </div>

                      {/* Card body */}
                      <div style={{ padding: '14px' }}>
                        <div style={{ marginBottom: '10px' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>Sujet</div>
                          <div style={{ fontSize: '0.875rem', color: '#1e293b', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {tpl.sujet || <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>Non défini</span>}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>Aperçu du corps</div>
                          <div style={{ fontSize: '0.8125rem', color: '#64748b', lineHeight: 1.5, maxHeight: '60px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' as const }}>
                            {tpl.corps_html.replace(/<[^>]+>/g, ' ').trim() || <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>Corps vide</span>}
                          </div>
                        </div>
                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                          <Link href="/dashboard/transport" style={{ fontSize: '0.8125rem', color: '#3b82f6', textDecoration: 'none', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                            Modifier
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Slots vides pour les relances manquantes */}
                  {[1, 2, 3].filter(n => !tpls.find(t => t.numero_relance === n)).map(n => (
                    <div key={n} style={{ borderRadius: '10px', border: '2px dashed #e2e8f0', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#94a3b8' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      <span style={{ fontSize: '0.8125rem' }}>{RELANCE_LABEL[n - 1]} — non configuré</span>
                      <Link href="/dashboard/transport" style={{ fontSize: '0.8125rem', color: '#3b82f6', textDecoration: 'none', fontWeight: 500 }}>
                        Créer →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
