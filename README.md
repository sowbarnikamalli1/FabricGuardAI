# FabricGuard AI - Complete Prototype

Full-stack prototype:
- Frontend: Angular + TypeScript + SCSS
- Backend: Python + FastAPI + SQLAlchemy
- Database: PostgreSQL
- API: REST
- AI integration point: placeholder for OpenCV/YOLO
- Hardware integration point: ESP32-CAM / ESP32 status endpoints

## Run with Docker
1. Install Docker Desktop.
2. Run:
   docker compose up --build
3. Frontend: http://localhost:4200
4. Backend docs: http://localhost:8000/docs

## Local frontend
cd frontend
npm install
npm start

## Local backend
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
"# FabricGuardAI" 
