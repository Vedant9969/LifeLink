# LifeLink — Cloud Deployment & Security Guide

## Cloud Architecture Overview

LifeLink employs a **3-tier decoupled cloud architecture** separating static edge delivery, application runtime, and managed persistence:

```text
                             INTERNET
                                │
                                ▼
                       ┌─────────────────┐
                       │  AWS CloudFront │
                       │   HTTPS / CDN   │
                       └────────┬────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │ React Frontend  │
                       │ AWS S3 Bucket   │
                       └────────┬────────┘
                                │ HTTPS API / WSS Sockets
                                ▼
                       ┌─────────────────┐
                       │     AWS EC2     │
                       │  Nginx + Node   │
                       │  PM2 Cluster    │
                       └────────┬────────┘
                                │
            ┌───────────────────┼───────────────────┐
            ▼                   ▼                   ▼
     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │   MongoDB   │     │   AWS S3    │     │ CloudWatch  │
     │    Atlas    │     │  (Optional) │     │ Monitoring  │
     │  (Managed)  │     │   Assets    │     │   & Alarms  │
     └─────────────┘     └─────────────┘     └─────────────┘
```

> [!NOTE]
> **Cloud Service Attribution**:
> * **AWS Services**: EC2 (compute runtime), S3 (static frontend hosting & media storage), CloudFront (global CDN & SSL termination), CloudWatch (observability), IAM (least-privilege access control).
> * **Third-Party Managed Cloud**: MongoDB Atlas (cloud database with automated replica set, encryption-at-rest, and GeoJSON 2dsphere indexing).

---

## 1. MongoDB Atlas Setup (Persistence Tier)

1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new Cluster (e.g. `M0 Sandbox` for testing or `M10 General` for production in AWS region `us-east-1` or `ap-south-1`).
3. Under **Database Access**, create a dedicated database user:
   * Role: `readWrite` on `lifelink` database.
   * Authentication: SCRAM with strong generated password.
4. Under **Network Access**, configure IP Access List:
   * Add the Elastic IP address of your AWS EC2 instance.
   * For staging testing, allow temporary access via designated corporate IP.
5. Obtain the connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/lifelink?retryWrites=true&w=majority
   ```

---

## 2. AWS EC2 Backend Deployment (Application Tier)

### Step 2.1: Provision EC2 Instance
1. Launch an Amazon EC2 instance:
   * AMI: **Ubuntu Server 22.04 LTS (HVM), SSD Volume Type**
   * Instance Type: `t3.small` or `t3.medium` (2 vCPU, 4 GiB RAM)
   * Storage: 20 GB gp3 root volume
2. Attach an **Elastic IP (EIP)** to the EC2 instance to ensure a static public IP address.
3. Configure **Security Group** inbound rules:
   * `SSH` (port 22): Restrict to administrator IP.
   * `HTTP` (port 80): `0.0.0.0/0` (for ACME challenge / HTTP redirect).
   * `HTTPS` (port 443): `0.0.0.0/0` (for secure API & WebSocket traffic).
   * Internal Node port 5000: *Do not expose directly to public internet; proxy via Nginx*.

### Step 2.2: Server Provisioning & Node.js Installation
SSH into your EC2 instance:
```bash
ssh -i your-key.pem ubuntu@<your-ec2-elastic-ip>
```

Update system packages and install Node.js 20 LTS:
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx git build-essential
sudo npm install -g pm2
```

### Step 2.3: Clone Repository & Configure Environment
```bash
sudo mkdir -p /var/www/lifelink
sudo chown -R ubuntu:ubuntu /var/www/lifelink
cd /var/www/lifelink

git clone <your-repo-url> .
cd server
npm ci --omit=dev
```

Create production `.env` file:
```bash
nano .env
```
Populate with production values:
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://<db_user>:<db_pass>@cluster0.xxxxx.mongodb.net/lifelink?retryWrites=true&w=majority
JWT_SECRET=<64-char-random-hex-string>
JWT_EXPIRES_IN=7d
ADMIN_PROVISION_KEY=<secure-admin-provisioning-key>
CLIENT_URL=https://d12345abcdef.cloudfront.net
CORS_ORIGIN=https://d12345abcdef.cloudfront.net,https://lifelink-relief.org
LOG_LEVEL=info
```

### Step 2.4: Process Management with PM2
Start the backend cluster using the provided configuration:
```bash
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

### Step 2.5: Nginx Reverse Proxy & SSL Configuration
Copy the production Nginx configuration:
```bash
sudo cp nginx-lifelink.conf /etc/nginx/sites-available/lifelink
sudo ln -s /etc/nginx/sites-available/lifelink /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

Obtain Let's Encrypt SSL certificate:
```bash
sudo certbot --nginx -d api.yourdomain.org
```

---

## 3. AWS S3 + CloudFront Frontend Deployment (Static Edge Tier)

### Step 3.1: Build React Application Locally
Configure production environment in `client/.env.production`:
```env
VITE_API_BASE_URL=https://api.yourdomain.org/api/v1
VITE_SOCKET_URL=https://api.yourdomain.org
```

Run Vite production build:
```bash
cd client
npm ci
npm run build
```
The optimized static distribution will be generated in `client/dist/`.

### Step 3.2: Create AWS S3 Bucket
1. Go to AWS S3 Console and click **Create bucket**.
2. Bucket name: `lifelink-frontend-dist` (choose region matching EC2, e.g. `us-east-1`).
3. Leave **Block all public access** enabled (*CloudFront Origin Access Control will be used to access the bucket securely*).
4. Upload `dist/` contents to S3:
   ```bash
   aws s3 sync dist/ s3://lifelink-frontend-dist --delete
   ```

### Step 3.3: Configure AWS CloudFront CDN
1. Go to CloudFront Console and create a new **Distribution**.
2. **Origin Domain**: Select the S3 bucket `lifelink-frontend-dist.s3.amazonaws.com`.
3. **Origin Access**: Choose **Origin Access Control (OAC)** and attach recommended policy to the S3 bucket.
4. **Viewer Protocol Policy**: **Redirect HTTP to HTTPS**.
5. **Allowed HTTP Methods**: `GET, HEAD, OPTIONS`.
6. **Default Root Object**: `index.html`.
7. **Custom Error Responses**:
   * HTTP Error Code `403` & `404` -> Customize Response: Response Page Path: `/index.html`, HTTP Response Code: `200 OK` (supports SPA client-side routing).
8. Deploy distribution and record the assigned CloudFront domain (e.g. `https://d12345abcdef.cloudfront.net`).

---

## 4. Production Security Hardening Verification

### Rate Limiter Verification
Authentication endpoints (`/api/v1/auth/login`, `/api/v1/auth/register`) limit traffic to 30 requests per 15-minute window per IP:
```bash
curl -i https://api.yourdomain.org/api/v1/auth/login
# Look for X-RateLimit-Limit: 30, X-RateLimit-Remaining
```

### Health & Readiness Probes
```bash
# Liveness probe (HTTP 200)
curl -i https://api.yourdomain.org/api/v1/health

# Readiness probe (HTTP 200 when MongoDB is connected, HTTP 503 if disconnected)
curl -i https://api.yourdomain.org/api/v1/ready
```

### Admin Registration Guard
Attempting public registration for `role: admin` without the secret provisioning key returns HTTP 403:
```bash
curl -X POST https://api.yourdomain.org/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Hacker","email":"hack@bad.org","password":"Password123!","role":"admin"}'
# Expected response: HTTP 403 FORBIDDEN_ROLE
```

---

## 5. CloudWatch Monitoring & Alerting

1. **EC2 Health Metric**: Monitor `CPUUtilization` and set an alarm at `> 80%` for 5 consecutive minutes.
2. **CloudWatch Logs Agent**: Install AWS CloudWatch unified agent on EC2:
   ```bash
   sudo apt install -y amazon-cloudwatch-agent
   ```
   Forward `/var/www/lifelink/server/logs/pm2-err.log` and `/var/log/nginx/error.log` to CloudWatch Log Group `/lifelink/production/api`.
3. **Synthetics Canary**: Create an AWS CloudWatch Synthetics Canary pinging `https://api.yourdomain.org/api/v1/health` every 1 minute with SNS alert notification to operations team.
