import { Link } from 'wouter'

export function NotFoundPage() {
  return (
    <div style={{ textAlign: 'center', padding: 80 }}>
      <h1 style={{ color: 'var(--text-primary)', fontSize: 48, fontWeight: 700, marginBottom: 16 }}>404</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Page not found</p>
      <Link href="/" style={{ background: 'var(--brand)', color: '#fff', borderRadius: 6, padding: '10px 20px', textDecoration: 'none' }}>
        Go Home
      </Link>
    </div>
  )
}
