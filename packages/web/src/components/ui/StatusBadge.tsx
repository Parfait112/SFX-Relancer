const STYLES: Record<string, { bg: string; color: string; dot: string; label: string }> = {
  pending:  { bg: 'var(--amber-50)',  color: 'var(--amber-600)', dot: 'var(--amber-600)', label: 'En attente' },
  approved: { bg: 'var(--green-50)',  color: 'var(--green-600)', dot: 'var(--green-600)', label: 'Approuvé' },
  stopped:  { bg: 'var(--gray-100)',  color: 'var(--gray-600)',  dot: 'var(--gray-400)',  label: 'Arrêté' },
  success:  { bg: 'var(--green-50)',  color: 'var(--green-600)', dot: 'var(--green-600)', label: 'Succès' },
  erreur:   { bg: 'var(--red-50)',    color: 'var(--red-600)',   dot: 'var(--red-600)',   label: 'Erreur' },
  connexion_error: { bg: 'var(--red-50)', color: 'var(--red-600)', dot: 'var(--red-600)', label: 'Erreur connexion' },
};

const DEFAULT = { bg: 'var(--gray-100)', color: 'var(--gray-600)', dot: 'var(--gray-400)', label: '' };

export default function StatusBadge({ statut }: { statut: string }) {
  const s = STYLES[statut] ?? DEFAULT;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      padding: '3px 9px', borderRadius: '99px',
      background: s.bg, color: s.color,
      fontSize: '0.75rem', fontWeight: 500, whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label || statut}
    </span>
  );
}
