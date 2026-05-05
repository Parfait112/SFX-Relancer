import { getSessionRole } from '../../../lib/auth';
import { getRelayConfigs } from '../../../actions/relay-config';
import { getTemplates } from '../../../actions/templates';
import TransportCard from '../../../components/TransportCard';
import AccessDenied from '../../../components/ui/AccessDenied';

const TYPES = ['Aérien', 'Maritime', 'Route'];

export default async function TransportPage() {
  const role = await getSessionRole();
  if (role !== 'admin') return <AccessDenied />;
  const [relayConfigs, templates] = await Promise.all([
    getRelayConfigs(),
    getTemplates(),
  ]);

  return (
    <div>
      <div style={{ marginBottom: '28px' }}>
        <h1 className="page-title">Transports &amp; Templates</h1>
        <p style={{ color: 'var(--gray-500)', marginTop: '4px', fontSize: '0.9375rem' }}>
          Configurez les délais de relance et les templates email par type de transport.
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {TYPES.map((type) => (
          <TransportCard
            key={type}
            typeTransport={type}
            relayConfigs={relayConfigs}
            templates={templates}
          />
        ))}
      </div>
    </div>
  );
}
