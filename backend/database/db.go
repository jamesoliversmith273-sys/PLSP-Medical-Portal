package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
)

var DB *sql.DB

func Init() {
	dsn := fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		getenv("DB_HOST", "localhost"),
		getenv("DB_PORT", "5432"),
		getenv("DB_USER", "postgres"),
		getenv("DB_PASSWORD", ""),
		getenv("DB_NAME", "plsp_med"),
		getenv("DB_SSLMODE", "disable"),
	)

	var err error
	DB, err = sql.Open("postgres", dsn)
	if err != nil {
		log.Fatalf("❌ Failed to open DB: %v", err)
	}

	DB.SetMaxOpenConns(25)
	DB.SetMaxIdleConns(5)

	if err = DB.Ping(); err != nil {
		log.Fatalf(
			"❌ Cannot connect to PostgreSQL (%s:%s / db=%s)\n   Error: %v\n   → Check your backend/.env credentials.",
			getenv("DB_HOST", "localhost"), getenv("DB_PORT", "5432"),
			getenv("DB_NAME", "plsp_med"), err,
		)
	}

	log.Println("✅ Connected to PostgreSQL")
	seed()
	log.Println("✅ Database ready")
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// seed inserts default users and sample students if the DB is empty.
// The schema.sql file must have already been applied.
func seed() {
	var count int
	if err := DB.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&count); err != nil {
		log.Fatalf("❌ Could not query users table: %v\n   → Have you run database/schema.sql yet?", err)
	}
	if count > 0 {
		log.Printf("⏭  Seed skipped (%d users already exist)", count)
		return
	}

	log.Println("🌱 Seeding default users and sample data…")

	type seedUser struct {
		name, email, pw, role, sid, title, init string
	}
	for _, u := range []seedUser{
		{"Juan Carl B. Reyes", "student@plsp.edu.ph", "student123", "student", "26-0045", "Student", "JR"},
		{"Dr. Trishan D. Faustino", "doctor@plsp.edu.ph", "doctor123", "doctor", "", "General Physician", "TF"},
		{"Dan Edward Matundan", "admin@plsp.edu.ph", "admin123", "admin", "", "System Administrator", "DM"},
	} {
		h, _ := bcrypt.GenerateFromPassword([]byte(u.pw), bcrypt.DefaultCost)
		DB.Exec(
			`INSERT INTO users (name,email,password,role,student_id,title,initials)
			 VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (email) DO NOTHING`,
			u.name, u.email, string(h), u.role, u.sid, u.title, u.init,
		)
	}

	rows := [][]string{
		{"26-0045", "Franziene F. Cabuhat", "College of Nursing", "BS Nursing", "1st Year", "January 15, 2007", "Female", "123 Brgy 21, San Pablo City, Laguna", "Roxie D. Faustino", "+63 912 345 6790", "120/80", "157 cm", "55 kg", "No known chronic illness", "Shrimp, Shellfish", "Stress-related headache", "Pending"},
		{"26-0052", "Zaire G. Faustino", "College of Nursing", "BS Nursing", "1st Year", "March 3, 2006", "Male", "45 Brgy 5, San Pablo City, Laguna", "Linda G. Faustino", "+63 917 234 5678", "118/76", "170 cm", "68 kg", "Asthma", "None", "Mild fever", "Pending"},
		{"26-10198", "Anna N. Cruz", "College of Nursing", "BS Nursing", "1st Year", "June 12, 2006", "Female", "89 Brgy 10, San Pablo City, Laguna", "Maria N. Cruz", "+63 918 345 6789", "110/70", "155 cm", "50 kg", "None", "Penicillin", "UTI", "Pending"},
		{"26-20176", "Pedro H. Garcia", "College of Nursing", "BS Nursing", "1st Year", "September 22, 2005", "Male", "12 Brgy 3, San Pablo City, Laguna", "Rosa H. Garcia", "+63 919 456 7890", "130/85", "175 cm", "72 kg", "Hypertension", "None", "Hypertensive episode", "Completed"},
		{"26-0254", "Mary Anne D. Condo", "College of Nursing", "BS Nursing", "1st Year", "November 5, 2006", "Female", "67 Brgy 14, San Pablo City, Laguna", "Jose D. Condo", "+63 920 567 8901", "115/75", "160 cm", "54 kg", "None", "None", "Dysmenorrhea", "Completed"},
	}
	for _, s := range rows {
		DB.Exec(
			`INSERT INTO students (id,name,dept,course,year,dob,gender,address,ec_name,ec_number,bp,height,weight,history,allergies,diagnosis,status)
			 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
			s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8], s[9], s[10], s[11], s[12], s[13], s[14], s[15], s[16],
		)
	}

	DB.Exec(`INSERT INTO logs (user_name,user_role,activity) VALUES ('System','admin','Initial seed complete')`)
	log.Println("✅ Seed complete")
}
