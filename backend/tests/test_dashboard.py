import unittest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.main import app, Base, Inspection, User, Batch, init_and_migrate_db, check_db_health, db

# Setup a clean in-memory SQLite database for isolated regression testing
TEST_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    try:
        db_session = TestingSessionLocal()
        yield db_session
    finally:
        db_session.close()

app.dependency_overrides[db] = override_get_db
client = TestClient(app)

class TestDashboardBackend(unittest.TestCase):

    def setUp(self):
        """Ensure schema is freshly initialized and migrated before each test."""
        Base.metadata.drop_all(bind=test_engine)
        init_and_migrate_db(test_engine)

    def tearDown(self):
        Base.metadata.drop_all(bind=test_engine)

    def test_migration_columns_exist(self):
        """Verify that migrations ensure all required columns exist on the inspections table."""
        with test_engine.connect() as conn:
            result = conn.execute(text("PRAGMA table_info(inspections)"))
            columns = [row[1] for row in result.fetchall()]
            self.assertIn("inference_mode", columns, "inference_mode column must be present")
            self.assertIn("bounding_boxes", columns, "bounding_boxes column must be present")
            self.assertIn("defect_type", columns)
            self.assertIn("quality_score", columns)

    def test_health_endpoint(self):
        """Verify health endpoint returns 200 and reports actual DB status."""
        response = client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn(data["status"], ["online", "degraded"])
        self.assertIn("database", data)
        self.assertEqual(data["database"], "online")
        self.assertIn("inference_mode", data)

    def test_hardware_status_endpoint(self):
        """Verify hardware/status returns 200 and reports accurate database status."""
        response = client.get("/api/hardware/status")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["backend"], "Online")
        self.assertEqual(data["database"], "Online")
        self.assertIn("camera", data)
        self.assertIn("esp32", data)

    def test_dashboard_empty_state(self):
        """Verify dashboard endpoint returns HTTP 200 and a valid empty-state when 0 records exist."""
        response = client.get("/api/dashboard")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_inspected"], 0)
        self.assertEqual(data["good_fabric"], 0)
        self.assertEqual(data["defective_fabric"], 0)
        self.assertEqual(data["quality_rate"], 100.0)
        self.assertEqual(data["pending_reviews"], 0)
        self.assertEqual(data["active_batches"], 0)
        self.assertEqual(data["recent_inspections"], [])
        self.assertEqual(data["defect_breakdown"], {
            "stain": 0,
            "hole": 0,
            "tear": 0,
            "thread_defect": 0
        })

    def test_dashboard_with_records(self):
        """Verify dashboard endpoint returns HTTP 200 and accurate metrics when records exist."""
        session = TestingSessionLocal()
        try:
            session.add(Inspection(
                inspection_id="INS-001",
                batch_id="BATCH-001",
                fabric_type="Cotton",
                fabric_color="White",
                defect_type="NONE",
                confidence=95,
                quality_score=98,
                status="GOOD",
                inference_mode="real"
            ))
            session.add(Inspection(
                inspection_id="INS-002",
                batch_id="BATCH-001",
                fabric_type="Cotton",
                fabric_color="White",
                defect_type="STAIN",
                confidence=89,
                quality_score=75,
                status="DEFECTIVE",
                inference_mode="real"
            ))
            session.commit()
        finally:
            session.close()

        response = client.get("/api/dashboard")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_inspected"], 2)
        self.assertEqual(data["good_fabric"], 1)
        self.assertEqual(data["defective_fabric"], 1)
        self.assertEqual(len(data["recent_inspections"]), 2)
        self.assertEqual(data["recent_inspections"][0]["inspection_id"], "INS-002")
        self.assertEqual(data["defect_breakdown"]["stain"], 1)
        self.assertEqual(data["defect_breakdown"]["hole"], 0)

    def test_database_failure_reporting(self):
        """Verify database failures are accurately reported as Disconnected and not falsely Online."""
        class FailingSession:
            def execute(self, statement):
                raise Exception("Database connection lost")

        failing_ok, failing_msg = check_db_health(FailingSession())
        self.assertFalse(failing_ok)
        self.assertIn("Disconnected", failing_msg)

if __name__ == "__main__":
    unittest.main()
