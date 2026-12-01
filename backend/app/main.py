import os
import hashlib
import hmac
import secrets
import json
import base64
import io
import logging
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, String, Integer, Float, DateTime, Text, Boolean, func, inspect, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker, Session

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("fabricguard")

app = FastAPI(title="FabricGuard AI Backend", version="2.0.0")

# ─── Configuration ────────────────────────────────────────────────────────────
JWT_SECRET = os.getenv("JWT_SECRET", "fabricguard-super-secret-key-2026")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./fabricguard.db")
INFERENCE_MODE = os.getenv("INFERENCE_MODE", "auto")   # "auto" | "real" | "demo"
CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.25"))
REJECT_THRESHOLD = float(os.getenv("REJECT_THRESHOLD", "0.40"))   # defect above this → DEFECTIVE
BASE_URL = os.getenv("BASE_URL", "http://localhost:8000")

# ─── Database ─────────────────────────────────────────────────────────────────
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(80), default="Lead Quality Engineer")
    department: Mapped[str] = mapped_column(String(100), default="Textile QA & Inspection")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Inspection(Base):
    __tablename__ = "inspections"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    inspection_id: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=True)
    batch_id: Mapped[str] = mapped_column(String(40), index=True, nullable=True)
    fabric_type: Mapped[str] = mapped_column(String(80), nullable=True)
    fabric_color: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    defect_type: Mapped[str] = mapped_column(String(80), default="NONE", nullable=True)
    confidence: Mapped[int] = mapped_column(Integer, default=0)
    quality_score: Mapped[int] = mapped_column(Integer, default=100)
    status: Mapped[str] = mapped_column(String(30), default="GOOD")
    image_path: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    inference_mode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, default="demo")
    bounding_boxes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)   # JSON
    # Legacy aliases kept for DB compatibility
    inspection_code: Mapped[Optional[str]] = mapped_column(String(40), unique=True, index=True, nullable=True)
    batch_code: Mapped[Optional[str]] = mapped_column(String(40), index=True, nullable=True)
    defect: Mapped[str] = mapped_column(String(80), default="NONE")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Batch(Base):
    __tablename__ = "batches"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    batch_code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    fabric_type: Mapped[str] = mapped_column(String(80), default="Cotton")
    inspected: Mapped[int] = mapped_column(Integer, default=0)
    defective: Mapped[int] = mapped_column(Integer, default=0)
    quality_rate: Mapped[float] = mapped_column(Float, default=100)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

def init_and_migrate_db(db_engine):
    """
    Safely and repeatably inspects the database and applies missing tables or columns.
    Works for both SQLite and PostgreSQL without deleting existing data.
    """
    Base.metadata.create_all(db_engine)
    try:
        inspector = inspect(db_engine)
        tables = inspector.get_table_names()
        if "inspections" in tables:
            columns = {c["name"] for c in inspector.get_columns("inspections")}
            with db_engine.begin() as conn:
                if "inference_mode" not in columns:
                    logger.info("Migrating: adding 'inference_mode' column to inspections")
                    conn.execute(text("ALTER TABLE inspections ADD COLUMN inference_mode VARCHAR(20) DEFAULT 'demo'"))
                if "bounding_boxes" not in columns:
                    logger.info("Migrating: adding 'bounding_boxes' column to inspections")
                    conn.execute(text("ALTER TABLE inspections ADD COLUMN bounding_boxes TEXT"))
                if "inspection_code" not in columns:
                    logger.info("Migrating: adding 'inspection_code' column to inspections")
                    conn.execute(text("ALTER TABLE inspections ADD COLUMN inspection_code VARCHAR(40)"))
                if "batch_code" not in columns:
                    logger.info("Migrating: adding 'batch_code' column to inspections")
                    conn.execute(text("ALTER TABLE inspections ADD COLUMN batch_code VARCHAR(40)"))
                if "defect" not in columns:
                    logger.info("Migrating: adding 'defect' column to inspections")
                    conn.execute(text("ALTER TABLE inspections ADD COLUMN defect VARCHAR(80) DEFAULT 'NONE'"))
    except Exception as e:
        logger.error(f"Database migration error: {e}", exc_info=True)

init_and_migrate_db(engine)

def check_db_health(session: Optional[Session] = None) -> tuple[bool, str]:
    """
    Actively checks whether the database is responsive.
    """
    try:
        if session:
            session.execute(text("SELECT 1"))
        else:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
        return True, "Online"
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return False, f"Disconnected: {type(e).__name__}"

# ─── ML Inference ─────────────────────────────────────────────────────────────
YOLO_WEIGHTS = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "runs", "detect", "fabricguard_yolo", "weights", "best.pt"
)

_yolo_model = None
_inference_mode_active = "demo"

def _load_yolo():
    global _yolo_model, _inference_mode_active
    if INFERENCE_MODE == "demo":
        logger.info("INFERENCE_MODE=demo — using demo adapter")
        _inference_mode_active = "demo"
        return
    try:
        from ultralytics import YOLO
        if not os.path.exists(YOLO_WEIGHTS):
            raise FileNotFoundError(f"Weights not found: {YOLO_WEIGHTS}")
        _yolo_model = YOLO(YOLO_WEIGHTS)
        _inference_mode_active = "real"
        logger.info(f"YOLO model loaded from {YOLO_WEIGHTS}  — LIVE MODEL active")
    except Exception as e:
        logger.warning(f"YOLO load failed ({e}). Falling back to demo inference.")
        _yolo_model = None
        _inference_mode_active = "demo"

_load_yolo()

DEMO_CLASSES = ["tear", "hole", "stain", "thread_defect"]
DEMO_RESULTS = [
    {"class": "stain",        "confidence": 0.87, "bbox": [0.15, 0.20, 0.45, 0.55], "quality": 78},
    {"class": "hole",         "confidence": 0.93, "bbox": [0.30, 0.10, 0.60, 0.40], "quality": 65},
    {"class": "tear",         "confidence": 0.91, "bbox": [0.05, 0.35, 0.70, 0.75], "quality": 60},
    {"class": "thread_defect","confidence": 0.84, "bbox": [0.20, 0.40, 0.55, 0.65], "quality": 82},
    # No-defect scenario
    {"class": None,           "confidence": 0.00, "bbox": None,                     "quality": 97},
    {"class": None,           "confidence": 0.00, "bbox": None,                     "quality": 99},
    {"class": "stain",        "confidence": 0.76, "bbox": [0.10, 0.15, 0.50, 0.60], "quality": 80},
]

def _demo_inference(image_bytes: bytes, filename: str):
    """Deterministic demo inference — same file → same result."""
    idx = hash(filename + str(len(image_bytes))) % len(DEMO_RESULTS)
    dr = DEMO_RESULTS[idx]
    defect_class = dr["class"]
    confidence = dr["confidence"]
    bbox = dr["bbox"]
    quality = dr["quality"]

    detections = []
    if defect_class:
        detections.append({
            "class": defect_class,
            "confidence": round(confidence, 4),
            "bbox_norm": bbox
        })

    return {
        "detections": detections,
        "defect_type": defect_class.upper().replace("_", " ") if defect_class else "NONE",
        "raw_defect_key": defect_class or "NONE",
        "confidence": int(confidence * 100),
        "quality_score": quality,
        "status": "DEFECTIVE" if (defect_class and confidence >= REJECT_THRESHOLD) else "GOOD",
        "inference_mode": "demo",
        "processing_time_ms": 42,
    }

def _real_inference(image_bytes: bytes):
    """Real YOLO inference on uploaded image bytes."""
    import cv2
    import numpy as np
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image")

    results = _yolo_model(img, conf=CONFIDENCE_THRESHOLD, verbose=False)

    detections = []
    best_conf = 0.0
    best_class = None
    h, w = img.shape[:2]

    for r in results:
        if r.boxes is None:
            continue
        for box in r.boxes:
            cls_id = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            cls_name = _yolo_model.names.get(cls_id, "unknown")
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            bbox_norm = [round(x1/w,4), round(y1/h,4), round(x2/w,4), round(y2/h,4)]
            detections.append({
                "class": cls_name,
                "confidence": round(conf, 4),
                "bbox_norm": bbox_norm
            })
            if conf > best_conf:
                best_conf = conf
                best_class = cls_name

    if best_class and best_conf >= REJECT_THRESHOLD:
        status = "DEFECTIVE"
        defect_type = best_class.upper().replace("_", " ")
        quality_score = max(40, 100 - int(best_conf * 60))
    else:
        status = "GOOD"
        defect_type = "NONE"
        quality_score = max(85, 100 - int(best_conf * 20)) if best_conf > 0 else 98

    return {
        "detections": detections,
        "defect_type": defect_type,
        "raw_defect_key": best_class or "NONE",
        "confidence": int(best_conf * 100),
        "quality_score": quality_score,
        "status": status,
        "inference_mode": "real",
        "processing_time_ms": 0,  # filled by caller
    }

def run_inference(image_bytes: bytes, filename: str):
    import time
    t0 = time.time()
    if _inference_mode_active == "real" and _yolo_model is not None:
        result = _real_inference(image_bytes)
    else:
        result = _demo_inference(image_bytes, filename)
    result["processing_time_ms"] = round((time.time() - t0) * 1000, 1)
    return result

# ─── Auth helpers ─────────────────────────────────────────────────────────────
class SignupRequest(BaseModel):
    full_name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class InspectionCreate(BaseModel):
    batch_id: str
    fabric_type: str
    fabric_color: Optional[str] = None
    defect_type: str = "NONE"
    confidence: int = 0
    quality_score: int = 100
    status: str = "GOOD"
    image_path: Optional[str] = None
    batch_code: Optional[str] = None
    defect: Optional[str] = None

class ReviewUpdate(BaseModel):
    action: str = "APPROVE"
    status: Optional[str] = None
    defect_type: Optional[str] = None
    notes: Optional[str] = None

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000).hex()
    return f"{salt}${key}"

def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, key = stored_hash.split("$", 1)
        test_key = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000).hex()
        return hmac.compare_digest(key, test_key)
    except Exception:
        return False

def create_token(user_id: int, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": (datetime.utcnow() + timedelta(days=7)).isoformat()}
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
    signature = hmac.new(JWT_SECRET.encode(), payload_b64.encode(), hashlib.sha256).hexdigest()
    return f"{payload_b64}.{signature}"

def verify_token(token: str) -> Optional[dict]:
    try:
        payload_b64, signature = token.split(".", 1)
        expected = hmac.new(JWT_SECRET.encode(), payload_b64.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(payload_b64.encode()).decode())
        if datetime.utcnow() > datetime.fromisoformat(payload["exp"]):
            return None
        return payload
    except Exception:
        return None

def seed_default_user():
    try:
        with SessionLocal() as session:
            if not session.query(User).filter(User.email == "admin@fabricguard.ai").first():
                session.add(User(
                    full_name="Dr. Sarah Jenkins",
                    email="admin@fabricguard.ai",
                    password_hash=hash_password("admin123"),
                    role="Lead Quality Engineer",
                    department="Textile QA & Inspection"
                ))
                session.commit()
    except Exception as e:
        logger.error(f"Seed user error: {e}")

seed_default_user()

# ─── Uploads dir ──────────────────────────────────────────────────────────────
upload_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

# ─── CORS ─────────────────────────────────────────────────────────────────────
origins = os.getenv("CORS_ORIGINS", "http://localhost:4200").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins + ["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── DB dependency ────────────────────────────────────────────────────────────
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()

def get_current_user(authorization: Optional[str] = Header(None), session: Session = Depends(db)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication token required")
    payload = verify_token(authorization[7:].strip())
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = session.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ─── Serializers & helpers ────────────────────────────────────────────────────
def serialize_inspection(r: Inspection, base_url: str = BASE_URL):
    img_path = r.image_path or ""
    if img_path.startswith("http"):
        img_url = img_path
    elif img_path:
        img_url = f"{base_url}{img_path}" if img_path.startswith("/") else f"{base_url}/{img_path}"
    else:
        img_url = ""

    ins_id = r.inspection_id or r.inspection_code or f"INS-{r.id:03d}"
    b_id = r.batch_id or r.batch_code or "DEFAULT"
    d_type = r.defect_type or r.defect or "NONE"

    bboxes = []
    if r.bounding_boxes:
        try:
            bboxes = json.loads(r.bounding_boxes)
        except Exception:
            bboxes = []

    return {
        "id": r.id,
        "inspection_id": ins_id,
        "inspection_code": ins_id,
        "batch_id": b_id,
        "batch_code": b_id,
        "fabric_type": r.fabric_type or "Cotton",
        "fabric_color": r.fabric_color or "Unknown",
        "defect_type": d_type,
        "defect": d_type,
        "confidence": int(r.confidence) if r.confidence is not None else 0,
        "quality_score": int(r.quality_score) if r.quality_score is not None else 100,
        "status": r.status or "GOOD",
        "image_path": img_path,
        "image_url": img_url,
        "inference_mode": r.inference_mode or "demo",
        "bounding_boxes": bboxes,
        "created_at": r.created_at.isoformat() if r.created_at else datetime.utcnow().isoformat()
    }

def generate_next_inspection_id(session: Session) -> str:
    rows = session.query(Inspection.inspection_id, Inspection.inspection_code).all()
    max_num = 0
    for r in rows:
        for val in (r[0], r[1]):
            if val and val.startswith("INS-"):
                try:
                    num = int(val[4:])
                    if num > max_num:
                        max_num = num
                except ValueError:
                    pass
    return f"INS-{max_num + 1:03d}"

def sync_batch_record(session: Session, batch_id: str, fabric_type: str):
    inspections_in_batch = session.query(Inspection).filter(
        (Inspection.batch_id == batch_id) | (Inspection.batch_code == batch_id)
    ).all()
    total = len(inspections_in_batch)
    defective = sum(1 for i in inspections_in_batch if i.status == "DEFECTIVE")
    avg_q = sum(i.quality_score for i in inspections_in_batch) / total if total > 0 else 100.0
    batch = session.query(Batch).filter(Batch.batch_code == batch_id).first()
    if not batch:
        batch = Batch(batch_code=batch_id, fabric_type=fabric_type or "Cotton",
                      inspected=total, defective=defective,
                      quality_rate=round(float(avg_q), 1), created_at=datetime.utcnow())
        session.add(batch)
    else:
        batch.inspected = total
        batch.defective = defective
        batch.quality_rate = round(float(avg_q), 1)
        if fabric_type:
            batch.fabric_type = fabric_type
    session.commit()

# ═══════════════════════════════════════════════════════════════════════════════
# API ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"}
    )

@app.get("/api/health")
def health(session: Session = Depends(db)):
    db_ok, db_msg = check_db_health(session)
    return {
        "status": "online" if db_ok else "degraded",
        "service": "FabricGuard AI",
        "version": "2.0.0",
        "database": "online" if db_ok else "offline",
        "database_status": db_msg,
        "inference_mode": _inference_mode_active,
        "yolo_loaded": _yolo_model is not None,
        "timestamp": datetime.utcnow().isoformat()
    }

# ─── Auth ─────────────────────────────────────────────────────────────────────
@app.post("/api/auth/signup")
@app.post("/api/auth/register")
def signup(req: SignupRequest, session: Session = Depends(db)):
    full_name = req.full_name.strip()
    email = req.email.strip().lower()
    password = req.password.strip()
    if not full_name:
        raise HTTPException(400, "Full name is required.")
    if not email or "@" not in email:
        raise HTTPException(400, "A valid email address is required.")
    if len(password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters.")
    if session.query(User).filter(User.email == email).first():
        raise HTTPException(400, "An account with this email already exists.")
    user = User(full_name=full_name, email=email,
                password_hash=hash_password(password),
                role="Quality Inspector",
                department="Textile QA & Inspection",
                created_at=datetime.utcnow())
    session.add(user)
    session.commit()
    session.refresh(user)
    return {"success": True, "message": "Account created. Please log in.",
            "user": {"id": user.id, "name": user.full_name, "email": user.email,
                     "role": user.role, "department": user.department}}

@app.post("/api/auth/login")
def login(req: LoginRequest, session: Session = Depends(db)):
    email = req.email.strip().lower()
    password = req.password.strip()
    if not email or not password:
        raise HTTPException(400, "Email and password are required.")
    user = session.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(401, "Invalid email or password.")
    token = create_token(user.id, user.email)
    return {"success": True, "token": token,
            "user": {"name": user.full_name, "email": user.email,
                     "role": user.role, "department": user.department}}

@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "name": current_user.full_name,
            "email": current_user.email, "role": current_user.role,
            "department": current_user.department}

@app.post("/api/auth/logout")
def logout():
    return {"success": True, "message": "Logged out successfully"}

# ─── Dashboard ────────────────────────────────────────────────────────────────
@app.get("/api/dashboard")
def dashboard(session: Session = Depends(db)):
    try:
        total = session.query(func.count(Inspection.id)).scalar() or 0
        defective = session.query(func.count(Inspection.id)).filter(Inspection.status == "DEFECTIVE").scalar() or 0
        good = total - defective
        quality = session.query(func.avg(Inspection.quality_score)).scalar()
        pending_reviews = session.query(func.count(Inspection.id)).filter(
            (Inspection.status == "NEEDS REVIEW") | (Inspection.confidence < 85)
        ).scalar() or 0
        active_batches = session.query(
            func.count(func.distinct(func.coalesce(Inspection.batch_id, Inspection.batch_code)))
        ).scalar() or 0

        # Defect breakdown for the 4 official classes
        defect_stats = {}
        for cls in ["STAIN", "HOLE", "TEAR", "THREAD_DEFECT", "THREAD DEFECT"]:
            cnt = session.query(func.count(Inspection.id)).filter(
                func.upper(func.coalesce(Inspection.defect_type, Inspection.defect)) == cls
            ).scalar() or 0
            clean_key = cls.replace(" ", "_")
            defect_stats[clean_key] = defect_stats.get(clean_key, 0) + cnt

        recent_rows = session.query(Inspection).order_by(Inspection.created_at.desc()).limit(10).all()
        recent = [serialize_inspection(r) for r in recent_rows]

        return {
            "total_inspected": total,
            "good_fabric": good,
            "defective_fabric": defective,
            "quality_rate": round(float(quality if quality is not None else (100 if total == 0 else 0)), 1),
            "pending_reviews": pending_reviews,
            "active_batches": active_batches,
            "defect_breakdown": {
                "stain": defect_stats.get("STAIN", 0),
                "hole": defect_stats.get("HOLE", 0),
                "tear": defect_stats.get("TEAR", 0),
                "thread_defect": defect_stats.get("THREAD_DEFECT", 0),
            },
            "recent_inspections": recent
        }
    except Exception as e:
        logger.error(f"Error loading dashboard: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Database error while querying dashboard: {str(e)}")

# ─── Inspections ──────────────────────────────────────────────────────────────
@app.get("/api/inspections")
def inspections(session: Session = Depends(db)):
    rows = session.query(Inspection).order_by(Inspection.created_at.desc()).limit(200).all()
    return [serialize_inspection(r) for r in rows]

@app.get("/api/inspections/{identifier}")
def get_inspection(identifier: str, session: Session = Depends(db)):
    row = session.query(Inspection).filter(
        (Inspection.inspection_id == identifier) | (Inspection.inspection_code == identifier)
    ).first()
    if not row and identifier.isdigit():
        row = session.query(Inspection).filter(Inspection.id == int(identifier)).first()
    if not row:
        raise HTTPException(404, f"Inspection '{identifier}' not found.")
    return serialize_inspection(row)

@app.post("/api/inspections")
def create_inspection(payload: InspectionCreate, session: Session = Depends(db)):
    inspection_id = generate_next_inspection_id(session)
    b_id = payload.batch_id or payload.batch_code or "BATCH-001"
    d_type = payload.defect_type or payload.defect or "NONE"
    row = Inspection(
        inspection_id=inspection_id, inspection_code=inspection_id,
        batch_id=b_id, batch_code=b_id,
        fabric_type=payload.fabric_type, fabric_color=payload.fabric_color,
        defect_type=d_type, defect=d_type,
        confidence=payload.confidence, quality_score=payload.quality_score,
        status=payload.status, image_path=payload.image_path,
        created_at=datetime.utcnow()
    )
    session.add(row)
    session.commit()
    session.refresh(row)
    sync_batch_record(session, b_id, payload.fabric_type)
    return {"message": "Inspection saved", "id": row.id,
            "inspection_id": row.inspection_id, "inspection": serialize_inspection(row)}

@app.post("/api/inspections/{identifier}/review")
def review_inspection(identifier: str, payload: ReviewUpdate, session: Session = Depends(db)):
    row = session.query(Inspection).filter(
        (Inspection.inspection_id == identifier) | (Inspection.inspection_code == identifier)
    ).first()
    if not row and identifier.isdigit():
        row = session.query(Inspection).filter(Inspection.id == int(identifier)).first()
    if not row:
        raise HTTPException(404, f"Inspection '{identifier}' not found.")
    if payload.status:
        row.status = payload.status
    elif payload.action == "APPROVE":
        row.status = "GOOD"
        row.defect_type = "NONE"
        row.defect = "NONE"
        row.quality_score = max(row.quality_score, 96)
    elif payload.action == "REJECT":
        row.status = "DEFECTIVE"
    elif payload.action == "CORRECT" and payload.defect_type:
        row.defect_type = payload.defect_type
        row.defect = payload.defect_type
        row.status = "GOOD" if payload.defect_type == "NONE" else "DEFECTIVE"
    session.commit()
    session.refresh(row)
    sync_batch_record(session, row.batch_id or row.batch_code or "DEFAULT", row.fabric_type or "Cotton")
    return {"message": "Review saved successfully", "inspection": serialize_inspection(row)}

# ─── Image Inspection (Main ML endpoint) ──────────────────────────────────────
@app.post("/api/inspect-image")
async def inspect_image(
    file: UploadFile = File(...),
    batch_id: str = Form(...),
    fabric_type: str = Form(...),
    fabric_color: Optional[str] = Form(None)
):
    allowed_types = {"image/jpeg", "image/jpg", "image/png"}
    filename = file.filename or "upload.png"
    ext = os.path.splitext(filename)[1].lower()
    if file.content_type not in allowed_types and ext not in {".jpg", ".jpeg", ".png"}:
        raise HTTPException(400, "Invalid file type. Only JPG and PNG are accepted.")

    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(400, "File exceeds 10 MB limit.")
    if len(contents) < 100:
        raise HTTPException(400, "File appears to be empty or invalid.")

    os.makedirs(upload_dir, exist_ok=True)
    safe_filename = f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{filename.replace(' ', '_')}"
    file_path = os.path.join(upload_dir, safe_filename)
    with open(file_path, "wb") as f:
        f.write(contents)

    try:
        inference = run_inference(contents, filename)
    except Exception as e:
        logger.error(f"Inference error: {e}")
        inference = _demo_inference(contents, filename)
        inference["inference_mode"] = "demo_fallback"

    session = SessionLocal()
    try:
        inspection_id = generate_next_inspection_id(session)
        defect_type = inference["defect_type"]
        confidence = inference["confidence"]
        quality_score = inference["quality_score"]
        status = inference["status"]
        inf_mode = inference["inference_mode"]
        bboxes_json = json.dumps(inference["detections"]) if inference.get("detections") else None

        # Map display defect type to normalized DB key
        db_defect = defect_type.replace(" ", "_")

        row = Inspection(
            inspection_id=inspection_id, inspection_code=inspection_id,
            batch_id=batch_id, batch_code=batch_id,
            fabric_type=fabric_type, fabric_color=fabric_color or "Unknown",
            defect_type=db_defect, defect=db_defect,
            confidence=confidence, quality_score=quality_score,
            status=status,
            image_path=f"/uploads/{safe_filename}",
            inference_mode=inf_mode,
            bounding_boxes=bboxes_json,
            created_at=datetime.utcnow()
        )
        session.add(row)
        session.commit()
        session.refresh(row)
        sync_batch_record(session, batch_id, fabric_type)

        logger.info(f"[{inf_mode.upper()}] {inspection_id}: {defect_type} conf={confidence}% quality={quality_score}% status={status}")

        return {
            "inspection_id": inspection_id,
            "batch_id": batch_id,
            "fabric_type": fabric_type,
            "fabric_color": fabric_color or "Unknown",
            "defect_type": defect_type,
            "confidence": confidence,
            "quality_score": quality_score,
            "status": status,
            "inference_mode": inf_mode,
            "detections": inference.get("detections", []),
            "processing_time_ms": inference.get("processing_time_ms", 0),
            "message": f"Inspection complete — {inf_mode.upper()} inference. Defect: {defect_type}",
            "image_path": f"/uploads/{safe_filename}",
            "image_url": f"{BASE_URL}/uploads/{safe_filename}",
            "created_at": row.created_at.isoformat()
        }
    finally:
        session.close()

# ─── Batches ──────────────────────────────────────────────────────────────────
@app.get("/api/batches")
def batches(session: Session = Depends(db)):
    results = session.query(
        func.coalesce(Inspection.batch_id, Inspection.batch_code).label("b_id"),
        func.max(Inspection.fabric_type).label("fabric_type"),
        func.count(Inspection.id).label("total"),
        func.avg(Inspection.quality_score).label("avg_quality"),
        func.max(Inspection.created_at).label("latest_activity")
    ).group_by(func.coalesce(Inspection.batch_id, Inspection.batch_code)).all()

    output = []
    for idx, r in enumerate(results, start=1):
        b_id = r.b_id or "UNKNOWN"
        total = r.total or 0
        defective = session.query(func.count(Inspection.id)).filter(
            func.coalesce(Inspection.batch_id, Inspection.batch_code) == b_id,
            Inspection.status == "DEFECTIVE"
        ).scalar() or 0
        output.append({
            "id": idx, "batch_id": b_id, "batch_code": b_id,
            "fabric_type": r.fabric_type or "Cotton",
            "inspected": total, "good": total - defective, "defective": defective,
            "quality_rate": round(float(r.avg_quality or 100), 1),
            "created_at": r.latest_activity.isoformat() if r.latest_activity else datetime.utcnow().isoformat()
        })
    return output

# ─── Analytics ────────────────────────────────────────────────────────────────
@app.get("/api/analytics")
def analytics(session: Session = Depends(db)):
    defect_counts = session.query(
        func.upper(func.coalesce(Inspection.defect_type, Inspection.defect)).label("defect_name"),
        func.count(Inspection.id).label("count")
    ).group_by(func.upper(func.coalesce(Inspection.defect_type, Inspection.defect))).all()

    defects = [{"name": r.defect_name or "NONE", "count": r.count} for r in defect_counts]

    fabric_counts = session.query(
        Inspection.fabric_type, func.count(Inspection.id).label("total")
    ).group_by(Inspection.fabric_type).all()

    fabrics = []
    for r in fabric_counts:
        f_type = r.fabric_type or "Unknown"
        f_defective = session.query(func.count(Inspection.id)).filter(
            Inspection.fabric_type == f_type, Inspection.status == "DEFECTIVE"
        ).scalar() or 0
        fabrics.append({"fabric": f_type, "total": r.total, "defective": f_defective})

    trend_rows = session.query(Inspection).order_by(Inspection.created_at.asc()).limit(30).all()
    trends = [{
        "inspection_id": r.inspection_id or r.inspection_code,
        "quality_score": r.quality_score, "confidence": r.confidence,
        "date": r.created_at.strftime("%b %d, %H:%M") if r.created_at else ""
    } for r in trend_rows]

    total = session.query(func.count(Inspection.id)).scalar() or 0
    defective_count = session.query(func.count(Inspection.id)).filter(Inspection.status == "DEFECTIVE").scalar() or 0
    avg_quality = session.query(func.avg(Inspection.quality_score)).scalar() or 0

    # Defect breakdown for the 4 primary classes
    def count_defect(name_upper):
        return session.query(func.count(Inspection.id)).filter(
            func.upper(func.coalesce(Inspection.defect_type, Inspection.defect)) == name_upper
        ).scalar() or 0

    return {
        "total_inspections": total,
        "defective_inspections": defective_count,
        "defect_rate": round((defective_count / total * 100) if total > 0 else 0, 1),
        "avg_quality": round(float(avg_quality), 1),
        "defects": defects,
        "fabrics": fabrics,
        "trends": trends,
        "defect_breakdown": {
            "stain": count_defect("STAIN"),
            "hole": count_defect("HOLE"),
            "tear": count_defect("TEAR"),
            "thread_defect": count_defect("THREAD_DEFECT"),
        }
    }

# ─── Hardware Status ──────────────────────────────────────────────────────────
@app.get("/api/hardware/status")
def hardware_status(session: Session = Depends(db)):
    db_ok, db_msg = check_db_health(session)
    return {
        "camera": "Disconnected — Demo Mode",
        "esp32": "Disconnected — Demo Mode",
        "oled": "Simulated (Prototype)",
        "buzzer": "Simulated (Prototype)",
        "ai_model": f"{'LIVE MODEL — YOLO Fabric Defect' if _inference_mode_active == 'real' else 'DEMO MODE — Simulated Inference'}",
        "inference_mode": _inference_mode_active,
        "backend": "Online",
        "database": "Online" if db_ok else "Disconnected",
        "database_status": db_msg,
        "timestamp": datetime.utcnow().isoformat()
    }

# ─── System Info ──────────────────────────────────────────────────────────────
@app.get("/api/system/info")
def system_info():
    return {
        "app": "FabricGuard AI",
        "version": "2.0.0",
        "inference_mode": _inference_mode_active,
        "yolo_weights": YOLO_WEIGHTS if _inference_mode_active == "real" else None,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "reject_threshold": REJECT_THRESHOLD,
        "defect_classes": ["tear", "hole", "stain", "thread_defect"],
        "timestamp": datetime.utcnow().isoformat()
    }
