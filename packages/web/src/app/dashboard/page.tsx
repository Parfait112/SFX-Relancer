import { prisma } from '../../lib/prisma';
import RelanceChart from '../../components/charts/RelanceChart';

function formatDate(d: Date) {
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export default async function DashboardPage() {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalSuccess,
    totalErreur,
    totalAudit,
    recentLogs,
    transportStats,
    relayConfigs,
    templates,
  ] = await Promise.all([
    prisma.auditLog.count({ where: { statut: 'success' } }),
    prisma.auditLog.count({ where: { statut: 'erreur' } }),
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      where: { date_envoi: { gte: sevenDaysAgo } },
      orderBy: { date_envoi: 'asc' },
    }),
    prisma.auditLog.groupBy({
      by: ['type_transport'],
      where: { statut: 'success' },
      _count: { id: true },
    }),
    prisma.relayConfig.count(),
    prisma.emailTemplate.count(),
  ]);

  const successRate = totalAudit > 0 ? Math.round((totalSuccess / totalAudit) * 100) : 0;

  // Build daily data for last 7 days
  const dailyMap: Record<string, { success: number; erreur: number }> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    dailyMap[formatDate(d)] = { success: 0, erreur: 0 };
  }
  for (const log of recentLogs) {
    const key = formatDate(new Date(log.date_envoi));
    if (dailyMap[key]) {
      if (log.statut === 'success') dailyMap[key].success++;
      else if (log.statut === 'erreur') dailyMap[key].erreur++;
    }
  }
  const dailyData = Object.entries(dailyMap).map(([date, v]) => ({ date, ...v }));

  const transportData = transportStats.map((t) => ({
    name: t.type_transport,
    value: t._count.id,
  }));

  const lastLogs = await prisma.auditLog.findMany({
    orderBy: { date_envoi: 'desc' },
    take: 6,
  });

  const STATUS_COLOR: Record<string, string> = {
    success: '#10b981', erreur: '#ef4444', connexion_error: '#f59e0b',
  };
  const STATUS_LABEL: Record<string, string> = {
    success: 'Succès', erreur: 'Erreur', connexion_error: 'Erreur connexion',
  };

  return (
    <div style={{ maxWidth: '1200px' }}>

      {/* Header */}
      <div style={{ marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
            Tableau de bord
          </h1>
          <p style={{ color: '#64748b', marginTop: '4px', fontSize: '0.9375rem' }}>
            Bienvenue sur SFX Relancer — suivi des relances clients en temps réel
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '99px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 0 3px rgba(16,185,129,0.2)' }} />
          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#15803d' }}>Système actif</span>
        </div>
      </div>

      {/* KPI Cards — cliquables */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        {[
          {
            label: 'Relances envoyées', value: totalSuccess, delta: '+12%',
            color: '#3b82f6', bg: '#eff6ff', href: '/dashboard/relances',
            hint: 'Voir l\'historique',
            icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            ),
          },
          {
            label: 'Erreurs d\'envoi', value: totalErreur, delta: '-3%',
            color: '#ef4444', bg: '#fef2f2', href: '/dashboard/erreurs',
            hint: 'Voir les erreurs',
            icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            ),
          },
          {
            label: 'Configs transport', value: relayConfigs, delta: null,
            color: '#8b5cf6', bg: '#f5f3ff', href: '/dashboard/transport',
            hint: 'Configurer',
            icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
                <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
              </svg>
            ),
          },
          {
            label: 'Templates email', value: templates, delta: null,
            color: '#f59e0b', bg: '#fffbeb', href: '/dashboard/templates',
            hint: 'Voir les templates',
            icon: (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            ),
          },
        ].map((kpi) => (
          <a key={kpi.label} href={kpi.href} style={{
            background: '#fff', borderRadius: '14px',
            border: '1px solid #e2e8f0',
            padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            textDecoration: 'none', cursor: 'pointer',
            transition: 'box-shadow 0.15s, border-color 0.15s, transform 0.1s',
          }}
          onMouseEnter={undefined}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ width: 40, height: 40, borderRadius: '10px', background: kpi.bg, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {kpi.icon}
              </div>
              {kpi.delta && (
                <span style={{
                  fontSize: '0.75rem', fontWeight: 600, padding: '3px 8px', borderRadius: '99px',
                  background: kpi.delta.startsWith('+') ? '#f0fdf4' : '#fef2f2',
                  color: kpi.delta.startsWith('+') ? '#15803d' : '#b91c1c',
                }}>
                  {kpi.delta}
                </span>
              )}
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1, letterSpacing: '-0.02em' }}>
                {kpi.value}
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px' }}>{kpi.label}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: kpi.color, fontWeight: 500, marginTop: '-4px' }}>
              {kpi.hint}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
            </div>
          </a>
        ))}
      </div>

      {/* Charts */}
      <div style={{ marginBottom: '24px' }}>
        <RelanceChart dailyData={dailyData} transportData={transportData} successRate={successRate} />
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

        {/* Recent activity */}
        <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>Activité récente</div>
              <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>6 derniers événements</div>
            </div>
            <a href="/dashboard/audit" style={{ fontSize: '0.8125rem', color: '#3b82f6', textDecoration: 'none', fontWeight: 500 }}>
              Voir tout →
            </a>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {lastLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: '#94a3b8', fontSize: '0.875rem' }}>
                Aucune activité
              </div>
            ) : lastLogs.map((log) => (
              <div key={log.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 8px', borderRadius: '8px' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_COLOR[log.statut] ?? '#94a3b8', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', color: '#1e293b', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {log.cotation_id} — {log.type_transport}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {log.client_email}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: STATUS_COLOR[log.statut] ?? '#94a3b8' }}>
                    {STATUS_LABEL[log.statut] ?? log.statut}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                    {new Date(log.date_envoi).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System info */}
        <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a', marginBottom: '4px' }}>Informations système</div>
          <div style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: '16px' }}>État de l&apos;application</div>

          {[
            { label: 'Application', value: 'SFX Relancer', status: 'ok' },
            { label: 'Version', value: '1.0.0', status: 'ok' },
            { label: 'Base de données', value: 'SFX_Relancer', status: 'ok' },
            { label: 'Worker', value: 'Node.js / TypeScript', status: 'ok' },
            { label: 'Dashboard', value: 'Next.js 14', status: 'ok' },
            { label: 'ORM', value: 'Prisma v5', status: 'ok' },
            { label: 'Authentification', value: 'JWT / bcrypt', status: 'ok' },
            { label: 'Email', value: 'Nodemailer / Outlook', status: totalSuccess > 0 ? 'ok' : 'warn' },
          ].map((item) => (
            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f8fafc' }}>
              <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>{item.label}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#1e293b' }}>{item.value}</span>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: item.status === 'ok' ? '#10b981' : '#f59e0b', display: 'inline-block' }} />
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
