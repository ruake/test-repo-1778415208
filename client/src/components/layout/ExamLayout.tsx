interface Props { children: React.ReactNode }

export function ExamLayout({ children }: Props) {
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', flexDirection: 'column',
    }}>
      <header style={{
        background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)',
        padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Exam Mode</span>
      </header>
      <main style={{ flex: 1, padding: 24, maxWidth: 800, margin: '0 auto', width: '100%' }}>
        {children}
      </main>
    </div>
  )
}
