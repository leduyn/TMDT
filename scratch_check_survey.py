import psycopg2
import sys

sys.stdout.reconfigure(encoding='utf-8')

def check_db():
    conn = psycopg2.connect("postgresql://postgres:123456@localhost:5432/vinago_db")
    cur = conn.cursor()
    
    print("=== QUESTIONS ===")
    cur.execute("SELECT id, code, title, type FROM survey_questions")
    for r in cur.fetchall():
        print(f"ID: {r[0]} | Code: {r[1]} | Title: {r[2]} | Type: {r[3]}")
        
    print("\n=== OPTIONS ===")
    cur.execute("SELECT id, question_id, label, value FROM survey_options")
    for r in cur.fetchall():
        print(f"ID: {r[0]} | Q_ID: {r[1]} | Label: {r[2]} | Value: {r[3]}")
        
    print("\n=== SUBMITTED DETAILS ===")
    cur.execute("SELECT id, question_id, option_id, value FROM survey_answer_details")
    for r in cur.fetchall():
        print(f"ID: {r[0]} | Q_ID: {r[1]} | Opt_ID: {r[2]} | Value: {r[3]}")
        
    cur.close()
    conn.close()

if __name__ == "__main__":
    check_db()
