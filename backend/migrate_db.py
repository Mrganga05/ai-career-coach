import sqlite3

conn = sqlite3.connect('career_coach.db')
cursor = conn.cursor()

# Get existing columns
cursor.execute('PRAGMA table_info(resume)')
existing_cols = [row[1] for row in cursor.fetchall()]
print('Existing columns:', existing_cols)

# Columns to add: (name, type, default)
new_columns = [
    ('overall_score', 'REAL', '0.0'),
    ('ats_score', 'REAL', '0.0'),
    ('keyword_score', 'REAL', '0.0'),
    ('experience_score', 'REAL', '0.0'),
    ('skill_score', 'REAL', '0.0'),
    ('formatting_score', 'REAL', '0.0'),
    ('impact_score', 'REAL', '0.0'),
]

for col_name, col_type, default in new_columns:
    if col_name not in existing_cols:
        sql = f"ALTER TABLE resume ADD COLUMN {col_name} {col_type} DEFAULT {default}"
        cursor.execute(sql)
        print(f"Added column: {col_name}")
    else:
        print(f"Column already exists: {col_name}")

conn.commit()
conn.close()
print("Migration complete!")
