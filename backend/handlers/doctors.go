package handlers

import (
	"net/http"

	"plsp-med/database"
	"plsp-med/models"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func GetDoctors(c *gin.Context) {
	rows, err := database.DB.Query(
		`SELECT id, name, email, COALESCE(title,'General Physician'), COALESCE(initials,'')
		 FROM users WHERE role='doctor' ORDER BY created_at DESC`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	type Doc struct {
		ID       int    `json:"id"`
		Name     string `json:"name"`
		Email    string `json:"email"`
		Title    string `json:"title"`
		Initials string `json:"initials"`
		Role     string `json:"role"`
		Status   string `json:"status"`
		Archived bool   `json:"archived"`
	}

	list := []Doc{}
	for rows.Next() {
		var d Doc
		d.Role, d.Status, d.Archived = "Doctor", "Active", false
		rows.Scan(&d.ID, &d.Name, &d.Email, &d.Title, &d.Initials)
		list = append(list, d)
	}
	c.JSON(http.StatusOK, list)
}

func AddDoctor(c *gin.Context) {
	var req models.AddDoctorRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Name and email are required"})
		return
	}

	var exists int
	database.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE email=$1`, req.Email).Scan(&exists)
	if exists > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
		return
	}

	hash, _ := bcrypt.GenerateFromPassword([]byte("doctor123"), bcrypt.DefaultCost)

	// Build initials from first letters of each word
	init := ""
	for _, word := range splitWords(req.Name) {
		if len(init) < 2 && len(word) > 0 {
			init += string([]rune(word)[:1])
		}
	}

	var id int
	err := database.DB.QueryRow(
		`INSERT INTO users (name,email,password,role,title,initials)
		 VALUES ($1,$2,$3,'doctor','General Physician',$4) RETURNING id`,
		req.Name, req.Email, string(hash), init,
	).Scan(&id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add doctor"})
		return
	}

	var adminName string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&adminName)
	addLog(adminName, "admin", "Added new doctor: "+req.Name)
	c.JSON(http.StatusCreated, gin.H{"message": "Doctor added — default password: doctor123", "id": id})
}

func DeleteDoctor(c *gin.Context) {
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE id=$1 AND role='doctor'`, c.Param("id")).Scan(&name)

	res, _ := database.DB.Exec(`DELETE FROM users WHERE id=$1 AND role='doctor'`, c.Param("id"))
	if n, _ := res.RowsAffected(); n == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Doctor not found"})
		return
	}

	var adminName string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&adminName)
	addLog(adminName, "admin", "Removed doctor: "+name)
	c.JSON(http.StatusOK, gin.H{"message": "Doctor removed"})
}

func GetLogs(c *gin.Context) {
	rows, err := database.DB.Query(
		`SELECT id, user_name, user_role, activity,
		        to_char(created_at,'MM/DD/YYYY'),
		        to_char(created_at,'HH12:MI AM')
		 FROM logs ORDER BY created_at DESC LIMIT 200`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	list := []models.Log{}
	for rows.Next() {
		var l models.Log
		rows.Scan(&l.ID, &l.UserName, &l.UserRole, &l.Activity, &l.Date, &l.Time)
		list = append(list, l)
	}
	c.JSON(http.StatusOK, list)
}

func GetStats(c *gin.Context) {
	var s models.Stats
	database.DB.QueryRow(`SELECT COUNT(*) FROM students WHERE archived=FALSE`).Scan(&s.TotalStudents)
	database.DB.QueryRow(`SELECT COUNT(*) FROM students WHERE status='Completed' AND archived=FALSE`).Scan(&s.CompletedRecords)
	database.DB.QueryRow(`SELECT COUNT(*) FROM students WHERE status='Pending'   AND archived=FALSE`).Scan(&s.PendingCheckups)
	database.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE role='doctor'`).Scan(&s.TotalDoctors)
	database.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE role='admin'`).Scan(&s.TotalAdmins)
	s.ActiveStaff = s.TotalDoctors
	c.JSON(http.StatusOK, s)
}

func splitWords(s string) []string {
	var words []string
	w := ""
	for _, r := range s {
		if r == ' ' || r == '.' {
			if w != "" {
				words = append(words, w)
				w = ""
			}
		} else {
			w += string(r)
		}
	}
	if w != "" {
		words = append(words, w)
	}
	return words
}
