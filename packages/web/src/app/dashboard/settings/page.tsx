import { getSmtpConfig } from '../../../actions/smtp';
import SmtpForm from '../../../components/forms/SmtpForm';

export default async function SettingsPage() {
  const config = await getSmtpConfig();

  return (
    <div>
      <div style={{ marginBottom: '28px' }}>
        <h1 className="page-title">Paramètres SMTP</h1>
        <p style={{ color: 'var(--gray-500)', marginTop: '4px', fontSize: '0.9375rem' }}>
          Configuration du compte Gmail utilisé pour l&apos;envoi des relances.
        </p>
      </div>
      <div className="card" style={{ padding: '32px', maxWidth: '560px' }}>
        <SmtpForm initialConfig={config} />
      </div>
    </div>
  );
}
