import { spawn } from 'child_process'

const prompt = 'Say hello world in JSON: {"message": "hello"}'

const proc = spawn('opencode', ['run', '--model', 'opencode/ring-2.6-1t-free', '--format', 'json', prompt], {
  env: { ...process.env },
  timeout: 30000,
})

let out = ''
proc.stdout.on('data', (d: Buffer) => { out += d.toString() })
proc.stderr.on('data', (d: Buffer) => { console.error('STDERR:', d.toString().slice(0, 200)) })
proc.on('close', code => {
  console.log('Exit code:', code)
  console.log('Output length:', out.length)
  console.log('Output:', out.slice(0, 300))
})
proc.on('error', (e) => console.error('Error:', e))

console.log('Spawning opencode...')
console.log('PATH:', process.env.PATH?.slice(0, 200))
