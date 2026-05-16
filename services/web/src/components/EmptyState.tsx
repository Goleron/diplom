interface EmptyStateProps {
  icon?: string
  message: string
}

export default function EmptyState({ icon = '📭', message }: EmptyStateProps) {
  return (
    <div style={{
      textAlign: 'center',
      padding: '40px 20px',
      color: 'var(--text-muted, #999)',
    }}>
      <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>{icon}</div>
      <p style={{ margin: 0, fontSize: '0.95rem' }}>{message}</p>
    </div>
  )
}
