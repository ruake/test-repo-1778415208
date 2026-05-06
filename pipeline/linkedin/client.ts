import { readFileSync } from 'fs'

const VERSION = process.env.LINKEDIN_API_VERSION ?? '202506'

export async function linkedInPost(body: object): Promise<string> {
  const payload = {
    author: process.env.LINKEDIN_PERSON_URN,
    visibility: 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
    ...body,
  }
  const res = await fetchWithRetry('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.headers.get('x-restli-id') ?? ''
}

export async function uploadImage(pngPath: string): Promise<string> {
  const init = await fetchWithRetry(
    'https://api.linkedin.com/rest/images?action=initializeUpload',
    {
      method: 'POST',
      body: JSON.stringify({
        initializeUploadRequest: { owner: process.env.LINKEDIN_PERSON_URN },
      }),
    }
  )
  const { value: { uploadUrl, image: imageUrn } } = await init.json() as {
    value: { uploadUrl: string; image: string }
  }
  await fetch(uploadUrl, { method: 'PUT', body: readFileSync(pngPath) })
  return imageUrn
}

async function fetchWithRetry(
  url: string,
  opts: RequestInit,
  retries = 3
): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url, {
      ...opts,
      headers: {
        Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
        'LinkedIn-Version': VERSION,
        'Content-Type': 'application/json',
        ...(opts.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(30_000),
    })
    if (res.ok) return res
    if (res.status === 429) {
      await new Promise(r => setTimeout(r, 2000 * (i + 1)))
    } else if (res.status < 500) {
      throw new Error(`LinkedIn ${res.status}: ${await res.text()}`)
    }
  }
  throw new Error('LinkedIn: max retries exceeded')
}
