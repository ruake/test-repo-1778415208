import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'wouter'
import { fetchers } from '../lib/query-client'

type Certification = {
  id: string
  name: string
  provider: string
  examCode?: string
  questionCount: number
  domains: { name: string; questionCount: number }[]
}

export function CertificationPage() {
  const { id } = useParams<{ id: string }>()
  const { data: certs, isLoading } = useQuery({ 
    queryKey: ['certifications'], 
    queryFn: fetchers.certifications 
  })
  const cert = (certs as Certification[] | undefined)?.find(c => c.id === id)

  if (isLoading) {
    return <div data-testid="certification-loading" style={{ color: 'var(--text-secondary)', padding: 20 }}>Loading certification...</div>
  }

  if (!cert) {
    return <div data-testid="certification-not-found" style={{ color: 'var(--text-secondary)', padding: 20 }}>Certification not found</div>
  }

  return (
    <div data-testid="certification-page" style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
      <Link href="/learn" style={{ color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none', display: 'inline-block', marginBottom: 16 }}>← Learn</Link>
      
      <h1 data-testid="certification-name" style={{ color: 'var(--text-primary)', fontSize: 24, fontWeight: 700, margin: '16px 0 4px' }}>{cert.name}</h1>
      
      <div style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <span>{cert.provider}</span>
        {cert.examCode && <span>· {cert.examCode}</span>}
        <span>· {cert.questionCount} total questions</span>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
        <Link href={`/practice?cert=${id}`} data-testid="practice-all-btn" style={{ display: 'inline-block', background: 'var(--brand)', color: '#fff', borderRadius: 6, padding: '10px 20px', textDecoration: 'none', fontWeight: 600 }}>
          Practice All
        </Link>
        <Link href={`/practice?cert=${id}&mode=mock`} data-testid="mock-exam-btn" style={{ display: 'inline-block', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 6, padding: '10px 20px', textDecoration: 'none', fontWeight: 600 }}>
          Mock Exam
        </Link>
      </div>

      <h2 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Domains</h2>
      <div data-testid="domain-list">
        {cert.domains?.map(d => (
          <div key={d.name} data-testid="domain-item" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-primary)', fontSize: 14 }}>{d.name}</span>
            <span style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>{d.questionCount} questions</span>
          </div>
        ))}
      </div>
    </div>
  )
}
