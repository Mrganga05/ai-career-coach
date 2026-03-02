# backend/app/seed.py
from .db import get_db
from bson.objectid import ObjectId

def seed():
    db = get_db()
    db.jobs.drop()
    db.users.drop()
    db.notifications.drop()

    jobs = [
      {"title":"AI Research Intern","company":"DeepMind India","required_skills":["deep learning","numpy","pytorch"],"experience_required":0,"location":"Remote","description":"Research tasks"},
      {"title":"Data Scientist","company":"TechCorp","required_skills":["python","sql","statistics"],"experience_required":1,"location":"Hyderabad","description":"Build ML pipelines"},
      {"title":"ML Engineer","company":"AIWorks","required_skills":["python","tensorflow","mlops"],"experience_required":2,"location":"Chennai","description":"Deploy models"},
      {"title":"Data Analyst","company":"DataWiz","required_skills":["power bi","sql","statistics"],"experience_required":1,"location":"Bangalore","description":"Data analysis"}
    ]

    db.jobs.insert_many(jobs)
    db.users.insert_one({
      "name":"Demo User","email":"user@example.com","skills":["python","numpy","pandas"],"experience":1,"location":"Hyderabad"
    })
    print("Seed complete.")

if __name__ == "__main__":
    seed()
