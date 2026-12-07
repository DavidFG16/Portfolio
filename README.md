# 🚀 Portfolio – DevOps Edition

A personal portfolio built from scratch with **HTML, CSS, and JavaScript**, without frontend frameworks, and enhanced with real **DevOps practices**: containerization, automated CI/CD, and deployment-ready infrastructure.

```
Local Code → Docker → GitHub Actions → Docker Hub
```

---

## 📖 Overview

This isn't just a static website. It's a fully containerized application with an automated pipeline that builds, tags, and publishes a production-ready Docker image on every push. The goal is to demonstrate how DevOps engineering applies even to the simplest projects, turning a personal portfolio into a deployable, reproducible system.

---

## 🛠️ Tech Stack

| Layer        | Technology          |
|--------------|---------------------|
| Frontend     | HTML · CSS · JavaScript |
| Animations   | GSAP (ScrollTrigger) · Lenis |
| Web Server   | Nginx (Alpine)      |
| Container    | Docker              |
| CI/CD        | GitHub Actions      |
| Registry     | Docker Hub          |

---

## 📁 Project Structure

```
Portfolio/
├── index.html                # Main page
├── style.css                 # Core styles
├── mediaqueries.css          # Responsive breakpoints
├── script.js                 # Core: smooth scroll, nav, i18n, contact form
├── terminal.js               # Terminal UI: boot sequence, interactive shell, reveals
├── i18n.js                   # EN/ES language support
├── assets/                   # Images, PDFs, favicon
├── Dockerfile                # Container definition (nginx:alpine)
├── nginx.conf                # Custom Nginx config
├── .dockerignore             # Files excluded from the image
├── .github/
│   └── workflows/
│       └── deploy.yml        # CI/CD pipeline
└── scripts/
    └── deploy.sh             # Automated deployment script
```

---

## 🐳 Docker Setup

The portfolio runs inside a lightweight **Nginx Alpine** container. The custom `nginx.conf` enables gzip compression, static asset caching, and security headers, with no hardcoded domains.

### Build & Run Locally

```bash
# Build the image
docker build -t portfolio-devops .

# Run the container
docker run -d -p 8080:80 --name portfolio portfolio-devops
```

Open **http://localhost:8080** and you're done.

```bash
# Stop & clean up
docker stop portfolio && docker rm portfolio
```

---

## ⚙️ CI/CD Pipeline

Every push to `main` triggers a **GitHub Actions** workflow that:

- Checks out the repository
- Builds the Docker image using Buildx with layer caching
- Tags it with `latest` and the short commit SHA
- Pushes it to Docker Hub

### Required GitHub Secrets

| Secret            | Description                         |
|-------------------|-------------------------------------|
| `DOCKER_USERNAME` | Your Docker Hub username            |
| `DOCKER_PASSWORD` | Docker Hub access token or password |

> 💡 Use a [Docker Hub Access Token](https://hub.docker.com/settings/security) instead of your password for better security.

---

## 📜 Deployment Script

The project includes a ready-to-use deployment script at **`scripts/deploy.sh`**. It automates the full container lifecycle on any machine with Docker installed, by stopping the old container, pulling the latest image, and starting a new one.

```bash
#!/usr/bin/env bash
set -euo pipefail

IMAGE="${1:-portfolio-devops:latest}"
CONTAINER_NAME="portfolio"
HOST_PORT=80

echo "▸ Stopping existing container (if any)..."
docker stop "$CONTAINER_NAME" 2>/dev/null || true
docker rm "$CONTAINER_NAME" 2>/dev/null || true

echo "▸ Pulling latest image: $IMAGE"
docker pull "$IMAGE" || echo "  (pull skipped – using local image)"

echo "▸ Starting container on port $HOST_PORT..."
docker run -d \
  --name "$CONTAINER_NAME" \
  --restart unless-stopped \
  -p "$HOST_PORT":80 \
  "$IMAGE"

echo "✔ Portfolio is live at http://$(hostname -I 2>/dev/null | awk '{print $1}' || echo 'localhost'):$HOST_PORT"
```

### Usage

```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh your-dockerhub-user/portfolio-devops:latest
```

> The script works on any server with Docker (cloud VPS, local machine, or CI runner). Cloud deployment (AWS, etc.) is entirely optional.

---

## 🌐 Custom Domain

The live site is served at **[davidgamboadevops.com](https://davidgamboadevops.com)** via **GitHub Pages**, with DNS managed in **Cloudflare**. The `CNAME` file at the repo root tells GitHub Pages which custom domain to serve.

| Type    | Name  | Value                                                              |
|---------|-------|--------------------------------------------------------------------|
| `A`     | `@`   | `185.199.108.153` · `185.199.109.153` · `185.199.110.153` · `185.199.111.153` |
| `AAAA`  | `@`   | `2606:50c0:8000::153` · `2606:50c0:8001::153` · `2606:50c0:8002::153` · `2606:50c0:8003::153` |
| `CNAME` | `www` | `davidfg16.github.io`                                              |

For self-hosted deployments (Docker image), the Nginx configuration uses `server_name _`, so it accepts requests on any domain out of the box. Just point a DNS **A record** to your server's public IP.

---

## 🎨 Design Proposals

The live site uses the **terminal / TUI** design. Two alternative designs are kept as open **draft pull requests** so they can be previewed at any time. They are archived ideas, not meant to be merged. They were branched from an older `main`, so GitHub shows conflicts on them; that's expected.

| Design | Where | Highlights |
|--------|-------|------------|
| **Terminal / TUI** (live) | `main` | Shell-style hero with boot sequence, command-styled sections, interactive shell (`/` or `Ctrl+K`) |
| **DevOps Infinity Loop** | branch `dfg/design-infinity` (draft PR) | Scroll-driven ∞ loop with the 8 DevOps stages; cards and skills travel around the loop |
| **Bento + Aurora** | branch `dfg/design-bento` (draft PR) | Bento grid, animated aurora background, pinned horizontal project gallery |
| **Original** | commit `4881e7c` | The design before the redesign |

### Preview a design locally

Any static server works, since the site needs no build step.

**Option A: GitHub CLI**

```bash
gh pr checkout dfg/design-infinity   # or: dfg/design-bento
python3 -m http.server 8080          # open http://localhost:8080
git switch main                      # back to the live design
```

**Option B: plain git**

```bash
git fetch origin
git switch dfg/design-bento          # creates a local tracking branch the first time
python3 -m http.server 8080
git switch main
```

**Option C: side by side with worktrees (no switching)**

```bash
git fetch origin
git worktree add ../portfolio-infinity dfg/design-infinity
git worktree add ../portfolio-bento dfg/design-bento
python3 -m http.server 8081 -d ../portfolio-infinity   # http://localhost:8081
python3 -m http.server 8082 -d ../portfolio-bento      # http://localhost:8082 (in another terminal)
```

Remove them later with `git worktree remove ../portfolio-infinity` (same for bento).

**Option D: Docker**

```bash
git switch dfg/design-infinity
docker build -t portfolio-devops:infinity .
docker run --rm -p 8080:80 portfolio-devops:infinity
```

To see the **original** design: `git switch --detach 4881e7c`, then `git switch main` to come back.

> Tip: hard-refresh the browser (`Cmd+Shift+R` / `Ctrl+Shift+R`) after switching, so cached CSS/JS from another design isn't reused.

---

## ✨ Final Note

This project is more than a portfolio; it's a demonstration of how **containerization, automation, and infrastructure thinking** can be applied to any project, no matter how small. Every push is built, tagged, and published automatically. Every deployment is one command away.

Built with 🛠️ by **David Gamboa**
