# Three-Tier Student Management System

A learning-focused three-tier application:
- **Presentation:** React + Vite, served by Nginx
- **Application:** Python Flask REST API
- **Data:** MySQL
- **DevOps:** Docker, Docker Compose, GitHub Actions, Docker Hub, AWS EC2

## Architecture

Browser -> React/Nginx (port 3000) -> Flask API (internal port 5000) -> MySQL (internal port 3306).

Only the frontend is published to the internet. Nginx proxies `/api/*` to Flask. MySQL is not published to the host.

## Run locally

Requirements: Docker Desktop or Docker Engine + Docker Compose plugin.

1. Copy `.env.example` to `.env` and change the database password:
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell: `Copy-Item .env.example .env`
2. Build and start:
   ```bash
   docker compose up --build -d
   ```
3. Open http://localhost:3000
4. Check API health: http://localhost:3000/api/health
5. Stop:
   ```bash
   docker compose down
   ```
   Remove database data too (destructive):
   ```bash
   docker compose down -v
   ```

The first startup creates the `students` table automatically. Data persists in the named `mysql_data` volume.

## GitHub and Docker Hub

1. Create a GitHub repository and push this project.
2. Create a Docker Hub account and two public repositories:
   - `student-frontend`
   - `student-backend`
3. In GitHub repository -> Settings -> Secrets and variables -> Actions, add:
   - `DOCKERHUB_USERNAME`
   - `DOCKERHUB_TOKEN` (Docker Hub access token, not account password)
   - `EC2_HOST` (EC2 public IPv4 or DNS)
   - `EC2_USER` (usually `ubuntu` for Ubuntu AMIs)
   - `EC2_SSH_KEY` (entire PEM private-key text)
4. The workflow `.github/workflows/deploy.yml` builds and pushes images on every push to `main`, then copies the production Compose file and deploys it to EC2.

## Prepare EC2 (Ubuntu)

Launch an Ubuntu EC2 instance. In its Security Group allow:
- SSH TCP 22 from **your IP only**
- Custom TCP 3000 from your IP for testing (or 80 from intended visitors if you later configure Nginx/ALB on port 80)

Do not expose 3306 or 5000 publicly.

Connect from PowerShell (use the actual key path and host):
```powershell
ssh -i "$env:USERPROFILE\Downloads\your-key.pem" ubuntu@EC2_PUBLIC_DNS
```
If Windows reports a key-permission warning, use Git Bash or Windows `icacls` to restrict the key file; never paste or commit the private key.

Install Docker Engine and the Compose plugin using Docker's official Ubuntu installation instructions. Then:
```bash
sudo mkdir -p /opt/student-management
sudo chown -R "$USER":"$USER" /opt/student-management
cd /opt/student-management
```

Create `/opt/student-management/.env` on EC2:
```env
MYSQL_DATABASE=studentdb
MYSQL_USER=appuser
MYSQL_PASSWORD=REPLACE_WITH_A_LONG_RANDOM_PASSWORD
MYSQL_ROOT_PASSWORD=REPLACE_WITH_ANOTHER_LONG_RANDOM_PASSWORD
```
Keep this file private:
```bash
chmod 600 .env
```

The GitHub Actions workflow copies `docker-compose.prod.yml` into this directory. It uses public Docker Hub images, so the EC2 host does not need a Docker Hub login.

After the workflow succeeds, visit:
`http://EC2_PUBLIC_IP:3000`

## Useful EC2 commands

```bash
cd /opt/student-management
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml restart
docker compose -f docker-compose.prod.yml down
```

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API and DB health |
| GET | `/api/students` | List students |
| POST | `/api/students` | Add student |
| PUT | `/api/students/<id>` | Update student |
| DELETE | `/api/students/<id>` | Delete student |

Example POST JSON:
```json
{"name":"Aarav Sharma","email":"aarav@example.com","course":"BCA"}
```

## Notes before production

This is a portfolio/learning starter, not a hardened production system. Add authentication/authorization, HTTPS, backups, secret management (for example AWS Secrets Manager), database migrations, logging/monitoring, resource limits, and a proper domain + TLS before real-world use. For production, prefer exposing port 80/443 through a reverse proxy or load balancer rather than 3000.
