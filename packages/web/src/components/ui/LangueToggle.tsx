'use client'

import { useTransition } from 'react'
import { updateLangueActive } from '../../actions/relay-config'

type Props = {
  typeTransport: string
  langueActive: string
  onToggle: (langue: string) => void
}

export default function LangueToggle({ typeTransport, langueActive, onToggle }: Props) {
  const [pending, startTransition] = useTransition()

  function toggle(langue: string) {
    if (langue === langueActive || pending) return
    onToggle(langue)
    startTransition(async () => {
      await updateLangueActive(typeTransport, langue)
    })
  }

  return (
    <div style={{
      display: 'inline-flex',
      borderRadius: '8px',
      border: '1px solid #e2e8f0',
      overflow: 'hidden',
      opacity: pending ? 0.6 : 1,
    }}>
      {(['fr', 'en'] as const).map((lang) => (
        <button
          key={lang}
          onClick={() => toggle(lang)}
          style={{
            padding: '5px 14px',
            fontSize: '0.8125rem',
            fontWeight: 600,
            border: 'none',
            cursor: pending ? 'wait' : 'pointer',
            background: langueActive === lang ? '#2563eb' : '#f8fafc',
            color: langueActive === lang ? '#fff' : '#64748b',
            transition: 'background 0.15s, color 0.15s',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {lang}
        </button>
      ))}
    </div>
  )
}
