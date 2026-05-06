import { runPipeline } from '../orchestrator.js'

const CERT_DOMAINS: Record<string, string[]> = {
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

export async function runDailyCerts(totalCount = 15) {
  const queue: Array<{ certId: string; domain: string }> = []
  for (const [certId, domains] of Object.entries(CERT_DOMAINS)) {
    for (const domain of domains) queue.push({ certId, domain })
  }

  for (let i = 0; i < Math.min(totalCount, queue.length); i++) {
    const { certId, domain } = queue[i % queue.length]
    await runPipeline({ type: 'certification', count: 1, certId, domain })
  }
}

if (process.argv[1]?.endsWith('daily-certs.ts') || process.argv[1]?.endsWith('daily-certs.js')) {
  runDailyCerts().catch(e => { console.error(e); process.exit(1) })
}
