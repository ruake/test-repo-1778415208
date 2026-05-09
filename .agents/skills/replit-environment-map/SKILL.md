# Replit Environment Map — Full System Reconnaissance

Use this skill when you need to understand the full capabilities, constraints, and available tooling in the Replit NixOS environment. This is the definitive reference for what's available, what's blocked, and what can be installed on-demand.

## Hardware Profile

| Spec | Value |
|------|-------|
| CPU | AMD EPYC 9B14, 8 vCPUs (4C/8T), x86_64 |
| RAM | 62 GB total (~8 GB cgroup limit) |
| GPU | None (no NVIDIA, no /dev/dri) |
| Disk | Workspace: 256G btrfs on /dev/nbd43 (2% used) |
| ISA Extensions | AVX-512 (BF16/VBMI/VNNI/BITALG/VPOPCNTDQ), AVX2, FMA, SHA-NI, VAES, VPCLMULQDQ |
| Container | Docker overlay, KVM guest on GCP |
| Kernel | Linux 6.14.11 NixOS SMP |
| Public IP | GCP compute range (e.g., 35.200.x.x) |

## Resource Limits (cgroup v2)

| Resource | Limit |
|----------|-------|
| CPU | 400% (4 cores, cpus 2-7) |
| Memory | 8 GB max, ~2 GB current, 0 swap |
| PIDs | 1024 max, ~200 current |
| IO Read | 100 MB/s, 1000 IOPS |
| IO Write | Unlimited |
| Open Files | 83886 (ulimit -n) |
| File Descriptors Total | ~1375 open |

## Linux Security

| Feature | Status |
|---------|--------|
| Capabilities (eff) | `cap_chown`, `cap_dac_override` only |
| Seccomp | Mode 2 (filters active), all actions available |
| NoNewPrivs | Enabled (1) |
| User Namespaces | Enabled (unprivileged_userns_clone=1) |
| UID/GID Map | 0→10000 inside NS, range 65536 |
| LSM | No AppArmor/SELinux labels |
| Privileged Ports | 80: BLOCKED, 443: OPEN |
| IP Forwarding | Enabled (ip_forward=1) |
| SYN Cookies | Enabled |
| Memory OOM | 363 OOM events, 77 OOM kills recorded |

## Process Namespace (shared with PID 1)

```
PID 1: pid1 --pid2-pooling     (Replit init)
PID 2: pid2 ...                (Replit supervisor, 0.0.5783)
User: runner (uid=1000, gid=1000, groups=1000)
Shell: /nix/store/.../bash-interactive
```

All processes share the same PID/net/mnt/user/cgroup namespaces as PID 1.

## Internet Connectivity

| Endpoint | Reachable | Latency |
|----------|-----------|---------|
| github.com | ✅ HTTP 200 | ~100ms |
| registry.npmjs.org | ✅ HTTP 200 | ~107ms |
| api.openai.com | ✅ HTTP 401 | ~300ms |
| api.anthropic.com | ✅ HTTP 405 | ~140ms |
| google.com | ✅ HTTP 200 | ~511ms |
| cdn.jsdelivr.net | ✅ HTTP 200 | ~159ms |
| nixos.org | ✅ TLS 1.3 | ~200ms |

- **Proxy**: None configured (direct internet)
- **DNS**: 127.0.0.1 (local resolver)
- **Gateway**: 172.31.101.97 via eth0
- **Container IP**: 172.31.101.98/27
- **HTTP/2 + HTTP/3**: Supported via curl 8.14.1

## Network Sockets & Servers

### Replit Infrastructure Sockets
- `/run/replit/socks/portauthority.sock` - Port mapping authority
- `/run/replit/socks/seccomp.sock` - Seccomp filter socket
- `/run/replit/socks/pid2ws.sock` - PID2 WebSocket
- `/run/replit/socks/pid2ping.0.sock` - PID2 ping/health

### Internal Services
- `localhost:53` - DNS resolver
- `localhost:18080` - Replit agent/port 0
- `0.0.0.0:22564` - App proxy port (mapped to external 3000)
- Internal hostnames: `helium` (PostgreSQL), `gitsafe`, `oidc.replit.internal`, `host.docker.internal`

### Port Binding
- Privileged (<1024): 80 BLOCKED, 443 OPEN
- Common: 3000/3001/5173/9090 OPEN, 8080 BLOCKED
- Random ports on 0.0.0.0 and 127.0.0.1: works
- UDP: binding works
- External proxy via `.replit` [[ports]] mapping: localPort → externalPort

## Core Language Stack (AVAILABLE NOW)

| Tool | Version | Path |
|------|---------|------|
| Node.js | 24.13.0 | /nix/store/.../nodejs-24.13.0-wrapped |
| npm | 11.13.0 | /nix/store/... |
| pnpm | 10.26.1 | /nix/store/.../pnpm-10.26.1 |
| yarn | 1.22.22 | /nix/store/.../yarn-1.22.22 |
| Bun | 1.3.6 | /nix/store/.../bun-1.3.6 |
| GCC | 14.3.0 | /nix/store/... |
| G++ | 14.3.0 | /nix/store/... |
| Perl | 5.38.2 | /usr/bin/perl |
| Make | 4.4.1 | /nix/store/... |
| TypeScript | 5.9.3 | workspace node_modules |
| Git | 2.50.1 | /usr/bin/git |
| Vim | 9.1.1336 | /nix/store/... |

### Node.js 24 Built-in Modules
All core modules available: `fs`, `path`, `os`, `crypto`, `http`, `https`, `net`, `dgram`, `dns`, `child_process`, `worker_threads`, `cluster`, `tls`, `v8`, `vm`, `wasi`, `perf_hooks`, `async_hooks`, `inspector`, `punycode`, `sqlite` (requires flag), `test` (requires flag).

- **Crypto**: 134 ciphers, 52 hashes, 82 curves, 8 DH groups, OpenSSL 3.6.0
- **V8**: 13.6.233.17, heap up to ~4.2 GB
- **Workers**: Worker threads functional
- **DNS**: A/AAAA/ANY resolution working

### Bun 1.3.6 Superpowers
- **Performance**: 3.6x faster than Node for CPU-bound (100M sqrt: 0.286s vs 1.036s)
- **Built-in**: `bun:sqlite` (SQLite), `bun:ffi` (FFI), built-in SQL, TOML, YAML parser, S3 client, Redis client
- **Built-in hashes**: SHA1/224/256/384/512, MD5, MD4
- **HTTP server**: Node.js `http` module compatible
- **bunx**: npx alternative, automatically installs packages
- **Version**: Node compat 24.3.0, Zig 0.14.1, WebKit, uWebSockets, mimalloc

## Development Tools

| Tool | Version | Notes |
|------|---------|-------|
| eslint | 9.39.4 | workspace |
| prettier | 3.6.2 | /nix/store/... |
| vitest | 1.6.1 | workspace |
| Playwright | 1.59.1 | workspace, browsers installable |
| jq | 1.7.1 | /nix/store/... |
| ripgrep (rg) | 14.1.1 | /nix/store/... |
| the_silver_searcher (ag) | 2.2.0 | /nix/store/... |

## Media & PDF

| Tool | Version | Capabilities |
|------|---------|-------------|
| FFmpeg | 6.1.2-full | h264, h265/HEVC, VP9, AV1, AAC, MP3, Opus, Vorbis, FLAC |
| ImageMagick | 7.1.2-7 | convert, identify, mogrify, montage, composite, display, animate, import |
| Poppler | system | pdftotext, pdfimages, pdfinfo, pdftoppm, pdftocairo |

## Binary Analysis

| Tool | Version |
|------|---------|
| strings | GNU Binutils 2.44 |
| objdump | GNU Binutils 2.44 |
| readelf | GNU Binutils 2.44 |
| nm | GNU Binutils 2.44 |
| xxd | vim-9.1.1336 |
| hexdump/hd | util-linux 2.41 |
| openssl | 3.0.13 (Ubuntu) |

## Databases

| Type | Status | Connection |
|------|--------|------------|
| PostgreSQL (Helium) | ✅ Running | `PGHOST=helium PGDATABASE=heliumdb PGUSER=postgres` |
| psql client | ✅ 16.10 | /nix/store/.../bin/psql |
| Replit KV | ✅ Available | `REPLIT_DB_URL` env var |

## Nix Package Manager

| Feature | Detail |
|---------|--------|
| Version | 2.31.1 (Determinate Nix 3.11.2) |
| Store | 707,099 paths in `/nix/store/` |
| Backend | `local-overlay` (shared cache at /mnt/cacache + writable at /mnt/nix) |
| Channel | nixpkgs-unstable (pinned to nixpkgs-25.05.tar.gz) |
| Cold start | ~5.8s for `nix-shell -p hello --run hello` |
| Eval cache | Cold first-run: ~2+ min; subsequent: seconds |
| Experimental | flakes, nix-command, local-overlay-store enabled |

### How to Install Packages

```bash
# Ephemeral (no install, runs in temp env):
nix-shell -p <package> --run "<command>"

# Persistent install:
nix profile install nixpkgs#<package>

# Search (first run slow, cached after):
nix search nixpkgs <term>
```

### Key Packages Available (confirmed in store)
- **Languages**: Python 3.8-3.13, Ruby 2.7-3.3, PHP, .NET 7/9, Go
- **Security**: nmap, sqlmap, metasploit-framework, nikto, john, wireshark-cli
- **Databases**: mysql80, sqlite, redis, mongodb, clickhouse-driver
- **ML**: pytorch, tensorflow, cuda-merged-12.2, cudatoolkit
- **DevOps**: docker-*, kubectl-*, helm, terraform-*, pulumi, ansible
- **Browsers**: chromium, firefox, playwright-driver
- **Dev**: strace, gdb, htop, tmux
- **TeX Live**: massive distribution

### Known Nix Store Paths
The store at `/mnt/cacache` is a shared read-only cache overlay with a writable upper layer at `/mnt/nix/store`. Overlay mount at `/nix/store` merges both. The store is 256G with 4.2G used.

## Replit Infrastructure

### Environment Variables (key)
```
REPLIT_ID=e4baa6d6-3200-4497-b93c-cc37c88830da
REPLIT_CLUSTER=pike
REPLIT_SUBCLUSTER=interactive
REPLIT_ENVIRONMENT=production
REPLIT_USER=rufake1
REPLIT_USERID=51285225
REPLIT_NIX_CHANNEL=stable-25_05
REPLIT_DEV_DOMAIN=*.pike.replit.dev
REPLIT_DB_URL=https://kv.replit.com/v0/<jwt>
REPL_CONTAINER=gcr.io/marine-cycle-160323/repl-base:...
DATABASE_URL=postgresql://postgres@helium/heliumdb
REPL_IDENTITY=v2.public.<jwt>       (container identity JWT)
PGHOST=helium
PGDATABASE=heliumdb
OPENCODE=1
OPENCODE_PID=<pid>
OPENCODE_PROCESS_ROLE=worker
```

### File System Layout
```
/replit/cafs/           Content-addressable filesystem (skills)
/run/replit/            Infrastructure sockets + env
/run/replit/socks/      pid2ping, pid2ws, portauthority sockets
/etc/replit/            JSON schemas (dotreplit.schema.json, artifact.schema.json)
/nix/store/             707K Nix packages
/mnt/cacache/nix/       Read-only Nix cache (shared)
/mnt/nix/               Writable Nix overlay
/pid2/                  PID2 bundles (read-only ext4)
/repl/                  Repl stats
```

### Port Mapping (from `.replit`)
```
localPort  → externalPort
22564      → 3000
24678      → 3001
5173       → 5173 (passthrough)
8081       → 80
```

### Replit Proxy Architecture
- `portauthority.sock` at `/run/replit/socks/` manages which local ports get proxied
- External domain: `*.pike.replit.dev`
- Exports domain: `*.expo.pike.replit.dev`
- Deployment target: `autoscale` with `application` router

## opencode Configuration

| Setting | Value |
|---------|-------|
| Version | 1.14.41 |
| Binary | `/home/runner/workspace/.config/npm/node_global/bin/opencode` |
| Process | Worker node (OPENCODE_PROCESS_ROLE=worker) |
| Stack | PNPM_WORKSPACE |
| Expert Mode | Enabled |
| Skills Available | 94 skills in `.agents/skills/` |

## Project Structure (Open Interview v2)

```
artifacts/
  api-server/           Express 5 backend
  open-interview/       React frontend app
  mockup-sandbox/       Design prototype sandbox
client/                 Frontend client
lib/
  api-spec/             OpenAPI spec
  api-zod/              Zod schemas
  api-client-react/     Auto-generated React API client
  db/                   Drizzle ORM schema
pipeline/               Data generation pipeline
tests/e2e/              Playwright E2E tests
scripts/                Build tools
```

### Package Scripts
```bash
pnpm dev                           # Start frontend dev server
pnpm build                         # Build for production
pnpm test:e2e                      # Playwright E2E tests
pnpm lint                          # ESLint check
pnpm typecheck                     # TypeScript check
pnpm generate                      # Run data generation pipeline
pnpm test:pipeline                 # Test pipeline modules
```

## Workflow Cheatsheet

### Install missing tool via Nix
```bash
# Quick ephemeral use:
nix-shell -p python3 --run "python3 script.py"

# Persistent install:
nix profile install nixpkgs#python313
nix profile install nixpkgs#nmap
nix profile install nixpkgs#strace
nix profile install nixpkgs#sqlite
```

### Resource monitoring
```bash
# Via /sys/fs/cgroup:
cat /sys/fs/cgroup/memory.current   # Memory usage
cat /sys/fs/cgroup/cpu.max          # CPU quota
cat /sys/fs/cgroup/pids.current     # Process count

# Via proc:
cat /proc/loadavg                   # Load average
cat /proc/meminfo                   # Memory info
```

### Port serving
```bash
# Start a server, it will be accessible at:
# https://<repl-id>-<port>.pike.replit.dev
# Or use the [[ports]] mapping in .replit
node -e "require('http').createServer((q,r)=>r.end('ok')).listen(5173)"
```

### Git workflow
```bash
# Remote: gitsafe-backup (git://gitsafe:5418/backup.git)
# Git LFS at http://gitsafe:5419
# No github remote configured
git push gitsafe-backup main
```

## Key Constraints

1. **No Python** by default - install via `nix-shell -p python313` (~free, cached in store)
2. **No systemd** - container uses Replit's pid1/pid2 init
3. **Docker CLI only** - daemon not running, no socket
4. **No sudo** - runner user has limited capabilities
5. **Privileged ports**: 80 blocked, 443 works (likely for proxy)
6. **Seccomp + NoNewPrivs** prevents syscall-heavy exploits
7. **Memory ceiling**: hard 8 GB cgroup limit, with OOM kills above that
8. **Nix eval cache**: cold first search takes 2+ minutes
9. **Test runner**: Playwright + Chromium (headless) with E2E tests
