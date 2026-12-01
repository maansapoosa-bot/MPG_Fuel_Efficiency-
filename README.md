# AutoMPG — Fuel Efficiency Prediction Platform

ML-powered vehicle fuel efficiency predictor — Random Forest model (R² 0.934) trained on 48,946 EPA vehicles, served via FastAPI, with a React dashboard for MPG prediction, trip planning, and fleet fuel cost analysis.

## Live Demo
- Frontend: deployed on Vercel  
- Backend: deployed on Render

## Tech Stack
- **ML:** scikit-learn · Random Forest · pandas · joblib
- **Backend:** FastAPI · uvicorn · Pydantic
- **Frontend:** React 19 · TypeScript · Vite · Recharts · Lucide

## Model Performance
| Metric | Value |
|--------|-------|
| R² Score | 0.9337 |
| MAE | ±0.87 MPG |
| Within ±2 MPG | 90.84% |
| Training vehicles | 39,156 |

## Features
- **MPG Predictor** — predict EPA combined MPG from 7 vehicle specs
- **Trip Planner** — estimate fuel cost with terrain & traffic adjustments
- **Vehicle Comparison** — side-by-side efficiency & cost analysis
- **Fuel Calculator** — annual cost & MPG sensitivity table
- **Fleet Insights** — multi-vehicle cost analysis
- **Reports** — trip history with CSV export

## Local Setup

### 1. Generate artifacts
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python scripts/prepare_artifacts.py
```

### 2. Run backend
```bash
cd backend
uvicorn app.main:app --port 8000 --reload
```

### 3. Run frontend
```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`, API at `http://localhost:8000/docs`.

## Dataset
EPA Fuel Economy dataset — 50,744 vehicles, 1984–2027.  
Source: [fueleconomy.gov](https://www.fueleconomy.gov/feg/download.shtml)
