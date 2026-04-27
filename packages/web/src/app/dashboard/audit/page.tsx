import { getQuotations } from '../../../actions/quotations';
import QuotationsTable from '../../../components/QuotationsTable';

export default async function AuditPage() {
  const quotations = await getQuotations();

  return (
    <div>
      <div style={{ marginBottom: '28px' }}>
        <h1 className="page-title">Cotations suivies</h1>
        <p style={{ color: 'var(--gray-500)', marginTop: '4px', fontSize: '0.9375rem' }}>
          Cotations récupérées depuis BrainOpx et suivies par le worker.
        </p>
      </div>
      <div className="card" style={{ padding: '24px' }}>
        <QuotationsTable initialRows={quotations} />
      </div>
    </div>
  );
}
