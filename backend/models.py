from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./interview_coach.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class InterviewSessionModel(Base):
    __tablename__ = "interview_sessions"

    session_id = Column(String(64), primary_key=True, index=True)
    candidate_name = Column(String(120), nullable=False)
    college_branch = Column(String(160), nullable=False)
    target_role = Column(String(80), nullable=False)
    preferred_language = Column(String(40), nullable=False)
    difficulty = Column(String(60), nullable=False)
    total_questions = Column(Integer, nullable=False)
    config_json = Column(Text, nullable=False)
    queue_json = Column(Text, nullable=False)
    history_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


def save_session_record(session_dict: dict) -> None:
    db = SessionLocal()
    try:
        existing = db.query(InterviewSessionModel).filter_by(session_id=session_dict["session_id"]).first()
        cfg = session_dict["config"]
        if existing:
            existing.queue_json = json.dumps(session_dict["question_queue"])
            existing.history_json = json.dumps(session_dict["history"])
        else:
            record = InterviewSessionModel(
                session_id=session_dict["session_id"],
                candidate_name=cfg["candidate_name"],
                college_branch=cfg["college_branch"],
                target_role=cfg["target_role"],
                preferred_language=cfg["preferred_language"],
                difficulty=cfg["difficulty"],
                total_questions=cfg["total_questions"],
                config_json=json.dumps(cfg),
                queue_json=json.dumps(session_dict["question_queue"]),
                history_json=json.dumps(session_dict["history"]),
            )
            db.add(record)
        db.commit()
    finally:
        db.close()
