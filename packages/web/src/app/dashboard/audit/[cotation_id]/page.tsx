import { notFound } from 'next/navigation';
import { getQuotationDetail, getQuotationAuditLogs, getAllTemplates } from '../../../../actions/manual-relance';
import StatusBadge from '../../../../components/ui/StatusBadge';
import ManualRelanceForm from '../../../../components/forms/ManualRelanceForm';

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ cotation_id: string }>;
}) {
  const { cotation_id } = await params;
  const decoded = decodeURIComponent(cotation_id);

  const [quotation, logs, allTemplates] = await Promise.all([
    getQuotationDetail(decoded),
    getQuotationAuditLogs(decoded),
    getAllTemplates(),
  ]);

  if (!quotation) notFound();

  const q = quotation!;
  const nextRelance = q.compteur_relances + 1;
  const canSend = q.statut === 'pending' && nextRelance <= 3;

  function substituteVars(text: string): string {
    return text
      .replace(/\{\{nom_client\}\}/g, q.code_client)
      .replace(/\{\{numero_cotation\}\}/g, q.cotation_id)
      .replace(/\{\{libelle_cotation\}\}/g, q.libele_cotation ?? '')
      .replace(/\{\{date_transmission\}\}/g, new Date(q.date_transmission).toLocaleDateString('fr-FR'))
      .replace(/\{\{type_transport\}\}/g, q.type_transport)
      .replace(/\{\{numero_relance\}\}/g, String(nextRelance));
  }

  const matchedTemplate = allTemplates.find(
    t => t.type_transport === q.type_transport && t.numero_relance === nextRelance
  ) ?? allTemplates.find(t => t.numero_relance === nextRelance)
    ?? allTemplates[0]
    ?? null;

  const defaultSubject = matchedTemplate?.sujet
    ? substituteVars(matchedTemplate.sujet)
    : `Relance ${nextRelance} — Cotation ${q.cotation_id}`;
  const defaultBody = matchedTemplate?.corps_html
    ? substituteVars(matchedTemplate.corps_html)
    : `<p>Bonjour,</p><p>Nous revenons vers vous concernant la cotation <strong>${q.cotation_id}</strong>.</p>`;

  const infoItems = [
    { label: 'Code client', value: q.code_client },
    { label: 'Transport', value: q.type_transport },
    { label: 'Date transmission', value: new Date(q.date_transmission).toLocaleDateString('fr-FR') },
    { label: 'Relances envoyées', value: String(q.compteur_relances) },
    { label: 'Dernière relance', value: q.date_derniere_relance ? new Date(q.date_derniere_relance).toLocaleDateString('fr-FR') : '—' },
  ];

  return (
    <div style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Back + Header */}
      <div style={{ flexShrink: 0, marginBottom: 20 }}>
        <a href="/dashboard/audit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: 16, textDecoration: 'none' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
          Retour aux cotations
        </a>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title" style={{ marginBottom: 2 }}>Cotation {q.cotation_id}</h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{q.email_client} · {q.type_transport}</p>
          </div>
          <StatusBadge statut={q.statut} />
        </div>
      </div>

      {/* Info cards row */}
      <div style={{ flexShrink: 0, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 }}>
        {infoItems.map(item => (
          <div key={item.label} className="card" style={{ padding: '12px 16px' }}>
            <p style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</p>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--gray-900)' }}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Two columns — fill remaining height */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, minHeight: 0 }}>

        {/* Left — Envoi manuel */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flexShrink: 0, marginBottom: 16 }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--gray-900)', marginBottom: 2 }}>
              {canSend ? `Envoyer la relance ${nextRelance}` : 'Envoi manuel'}
            </h2>
            {canSend && (
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
                Destinataire : <strong>{q.email_client}</strong>
              </p>
            )}
          </div>

          {canSend ? (
            <div style={{ flex: 1, overflow: 'auto' }}>
              <ManualRelanceForm
                cotationId={q.cotation_id}
                defaultSubject={defaultSubject}
                defaultBody={defaultBody}
                templates={allTemplates}
                typeTransport={q.type_transport}
                nextRelance={nextRelance}
                codeClient={q.code_client}
                numeroCotation={q.cotation_id}
                dateTransmission={new Date(q.date_transmission).toLocaleDateString('fr-FR')}
                libelleCotation={q.libele_cotation ?? ''}
              />
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: 'var(--gray-400)', fontSize: '0.9375rem', textAlign: 'center' }}>
                {q.statut === 'approved' && 'Cotation approuvée — aucune relance nécessaire.'}
                {q.statut === 'stopped' && 'Relances arrêtées (3/3 atteint).'}
                {q.statut === 'pending' && nextRelance > 3 && 'Nombre maximum de relances atteint.'}
              </p>
            </div>
          )}
        </div>

        {/* Right — Historique */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <h2 style={{ flexShrink: 0, fontSize: '0.9375rem', fontWeight: 700, color: 'var(--gray-900)', marginBottom: 16 }}>
            Historique des relances
          </h2>

          <div style={{ flex: 1, overflow: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem', textAlign: 'center' }}>
                  Aucune relance envoyée pour cette cotation.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {logs.map((log, i) => (
                  <div key={log.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 0',
                    borderBottom: i < logs.length - 1 ? '1px solid #f1f5f9' : 'none',
                  }}>
                    <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem', flexShrink: 0 }}>
                      {log.numero_relance}
                    </span>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                      {new Date(log.date_envoi).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <StatusBadge statut={log.statut} />
                    {log.message_erreur && (
                      <span style={{ fontSize: '0.75rem', color: '#dc2626', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }} title={log.message_erreur}>
                        {log.message_erreur}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
