import { runPipeline } from '../orchestrator.js'
import { readFileSync, existsSync } from 'fs'

const CERTS_META = 'data/meta/certifications.json'

interface CertMeta { id: string; domains: string[] }

// Bootstrap domains for first run (before any DB content exists)
const BOOTSTRAP_DOMAINS: Record<string, string[]> = {
  'cka':     ['Cluster Architecture', 'Workloads', 'Services & Networking', 'Storage', 'Troubleshooting'],
  'ckad':    ['Application Design', 'Deployment', 'Observability', 'Services', 'Environment Config'],
  'cks':     ['Cluster Setup', 'Hardening', 'Supply Chain Security', 'Monitoring', 'Incident Response'],
  'aws-saa': ['Design Resilient', 'High-Performing', 'Secure', 'Cost-Optimized'],
  'aws-dva': ['Development', 'Security', 'Deployment', 'Troubleshooting', 'Refactoring'],
  'aws-soa': ['Monitoring', 'Reliability', 'Deployment', 'Security', 'Networking', 'Cost'],
  'aws-dop': ['SDLC Automation', 'Config Management', 'Monitoring', 'Policies', 'Incident'],
  'aws-mls': ['Data Engineering', 'EDA', 'Modeling', 'ML Implementation', 'Operations'],
  'terraform-associate': ['IaC Concepts', 'Terraform Basics', 'State', 'Modules', 'Workflows'],
}

function loadCerts(): CertMeta[] {
  if (!existsSync(CERTS_META)) {
    // Bootstrap: use hardcoded list only on first run
    return Object.entries(BOOTSTRAP_DOMAINS).map(([id, domains]) => ({ id, domains }))
  }
  try {
    const metas = JSON.parse(readFileSync(CERTS_META, 'utf8')) as CertMeta[]
    // If domains are empty (new cert added via DB), fall back to bootstrap
    return metas.map(m => ({
      id: m.id,
      domains: m.domains?.length ? m.domains : (BOOTSTRAP_DOMAINS[m.id] ?? ['General']),
    }))
  } catch { return [] }
}

export async function runDailyCerts(totalCount = 15) {
  const certs = loadCerts()
  if (!certs.length) { console.log('[certs] No certifications available'); return }

  const queue: Array<{ certId: string; domain: string }> = []
  for (const { id, domains } of certs) {
    for (const domain of domains) queue.push({ certId: id, domain })
  }

  const tasks = Array.from({ length: Math.min(totalCount, queue.length) }, (_, i) => {
    const item = queue[i % queue.length]!
    const { certId, domain } = item
    return runPipeline({ type: 'certification', count: 1, certId, domain })
      .then(s => { console.log(`[cert/${certId}/${domain}] stored=${s.stored} ${s.throughput.toFixed(2)}/s`); return s })
  })

  const results = await Promise.allSettled(tasks)
  const totals = results.reduce((acc, r) => {
    if (r.status === 'fulfilled') { acc.stored += r.value.stored; acc.failed += r.value.failed }
    return acc
  }, { stored: 0, failed: 0 })
  console.log(`[certs] total stored=${totals.stored} failed=${totals.failed}`)
}

if (process.argv[1]?.endsWith('daily-certs.ts') || process.argv[1]?.endsWith('daily-certs.js')) {
  runDailyCerts().catch(e => { console.error(e); process.exit(1) })
}
