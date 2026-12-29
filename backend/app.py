import os
import time
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

app = Flask(__name__)

db_host = os.getenv("DB_HOST", "db")
db_port = os.getenv("DB_PORT", "3306")
db_name = os.getenv("DB_NAME", "studentdb")
db_user = os.getenv("DB_USER", "appuser")
db_password = os.getenv("DB_PASSWORD", "change_this_app_password")

app.config["SQLALCHEMY_DATABASE_URI"] = (
    f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)


class Student(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    course = db.Column(db.String(80), nullable=False)

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email, "course": self.course}


def initialize_database():
    # MySQL may take a little longer on first boot. Retry before failing startup.
    for attempt in range(15):
        try:
            with app.app_context():
                db.create_all()
                db.session.execute(text("SELECT 1"))
            print("Database is ready.")
            return
        except OperationalError:
            if attempt == 14:
                raise
            print("Waiting for MySQL...")
            time.sleep(4)


@app.get("/api/health")
def health():
    db.session.execute(text("SELECT 1"))
    return jsonify({"status": "ok", "database": "connected"})


@app.get("/api/students")
def get_students():
    students = Student.query.order_by(Student.id.desc()).all()
    return jsonify([student.to_dict() for student in students])


@app.post("/api/students")
def add_student():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    course = (data.get("course") or "").strip()
    if not name or not email or not course:
        return jsonify({"error": "name, email and course are required"}), 400
    student = Student(name=name, email=email, course=course)
    try:
        db.session.add(student)
        db.session.commit()
        return jsonify(student.to_dict()), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not save student. Email may already exist."}), 409


@app.put("/api/students/<int:student_id>")
def update_student(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    course = (data.get("course") or "").strip()
    if not name or not email or not course:
        return jsonify({"error": "name, email and course are required"}), 400
    student.name, student.email, student.course = name, email, course
    try:
        db.session.commit()
        return jsonify(student.to_dict())
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update student. Email may already exist."}), 409


@app.delete("/api/students/<int:student_id>")
def delete_student(student_id):
    student = db.session.get(Student, student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404
    db.session.delete(student)
    db.session.commit()
    return jsonify({"message": "Student deleted"})


if __name__ == "__main__":
    initialize_database()
    app.run(host="0.0.0.0", port=5000)
