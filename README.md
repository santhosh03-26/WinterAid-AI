# WarmthBridge

An AI-powered platform connecting winter-item donors with shelters that need blankets, jackets, boots, gloves, and other cold-weather essentials.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18 + Vite + Tailwind CSS v4 + Lucide Icons |
| **Backend** | Python 3.13 (`backend/lambda_handler.py`) |
| **Database** | AWS DynamoDB (`Shelters`, `Needs`, `Donations` tables with GSI) |
| **API** | AWS API Gateway HTTP API (v2) |
| **Compute** | AWS Lambda |
| **AI** | Amazon Bedrock (`bedrock-runtime` Converse API) with local semantic fallback |
| **IaC** | AWS SAM (`infra/template.yaml`) |

## Project Structure

```text
.
├── backend/
│   ├── lambda_handler.py          # Unified AWS Lambda entry point (API Gateway v2)
│   ├── local_server.py            # Zero-dependency local HTTP server for dev
│   ├── requirements.txt           # boto3 for DynamoDB & Bedrock
│   ├── src/
│   │   ├── handlers/              # shelters, donations, matching endpoints
│   │   ├── services/
│   │   │   ├── db.py              # AWS DynamoDB repository + local JSON dev store
│   │   │   ├── bedrock_service.py # Amazon Bedrock Converse API + fallback engine
│   │   │   └── seed_data.py       # Realistic initial shelters, needs & pledges
│   │   └── utils.py
│   └── tests/
│       └── test_handlers.py       # Unit tests for API routes & matching logic
├── frontend/
│   ├── src/
│   │   ├── components/            # DonorMatchPanel, ShelterDirectory, PledgeTracker, modals
│   │   ├── api.js                 # Fetch wrapper pointed at VITE_API_BASE_URL or /api proxy
│   │   ├── constants.js
│   │   └── App.jsx
│   ├── vite.config.js             # Dev proxy /api -> http://127.0.0.1:8000
│   └── package.json
└── infra/
    ├── template.yaml              # AWS SAM template (DynamoDB, Lambda, API Gateway, IAM)
    └── samconfig.toml.example
```

## Run Locally (No AWS Credentials Required)

### 1. Start the Python Lambda API Emulator
```bash
cd backend
python3 local_server.py
```
This runs on `http://127.0.0.1:8000` and routes requests straight through `lambda_handler.handler` using a local JSON store (`local_data.json`) and a Bedrock-compatible semantic matching fallback.

### 2. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` directly to your local Python server.

### 3. Run Backend Tests
```bash
cd backend
python3 -m unittest discover -s tests -v
```

## Deploy to AWS

1. Ensure the **AWS CLI** and **AWS SAM CLI** are installed and configured (`aws configure`).
2. Enable model access for your chosen foundation model (default: `anthropic.claude-3-haiku-20240307-v1:0`) in the **Amazon Bedrock** console in your target region.
3. Deploy the backend stack:
   ```bash
   cd infra
   cp samconfig.toml.example samconfig.toml
   sam build
   sam deploy --guided
   ```
4. Copy the `ApiEndpoint` output from SAM into `frontend/.env`:
   ```env
   VITE_API_BASE_URL=https://<api-id>.execute-api.<region>.amazonaws.com
   ```
5. Build the frontend (`cd frontend && npm run build`) and host `dist/` on **Amazon S3 + CloudFront** or **AWS Amplify**.

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service status, active runtime/DB/AI engine, live KPI counts |
| `GET` | `/shelters` | List shelters with nested needs (supports `?category=`, `?urgency=`, `?q=`) |
| `GET` | `/shelters/{id}` | Retrieve a single shelter and its open needs |
| `POST` | `/shelters` | Register a new shelter |
| `POST` | `/shelters/{id}/needs` | Post a new urgent winter need |
| `GET` | `/donations` | List pledges (supports `?status=`) |
| `POST` | `/donations` | Create a pledge and atomically increment `quantityFulfilled` |
| `PATCH` | `/donations/{id}/status` | Update status (`matched` → `scheduled` → `dropped_off` → `delivered` / `cancelled`) |
| `POST` | `/match` | Rank open shelter needs against a donation using Amazon Bedrock |
| `POST` | `/ai/parse-item` | Extract structured item metadata from a donor's free-text note |
| `POST` | `/ai/shelter-summary` | Generate a concise donor-ready urgency briefing for a shelter |
