package handlers

import (
	"database/sql"
	"net/http"

	"plsp-med/database"
	"plsp-med/models"

	"github.com/gin-gonic/gin"
)

const selectSQL = `
	SELECT id,name,dept,course,year,dob,gender,address,ec_name,ec_number,
	       bp,height,weight,history,allergies,diagnosis,status,archived,
	       to_char(created_at,'YYYY-MM-DD HH24:MI'),
	       to_char(updated_at,'YYYY-MM-DD HH24:MI')
	FROM students`

func scan(row interface{ Scan(...any) error }) (models.Student, error) {
	var s models.Student
	var ca, ua sql.NullString
	err := row.Scan(
		&s.ID, &s.Name, &s.Dept, &s.Course, &s.Year, &s.Dob, &s.Gender,
		&s.Address, &s.EcName, &s.EcNumber,
		&s.Bp, &s.Height, &s.Weight,
		&s.History, &s.Allergies, &s.Diagnosis,
		&s.Status, &s.Archived, &ca, &ua,
	)
	s.CreatedAt = ca.String
	s.UpdatedAt = ua.String
	return s, err
}

func GetAllStudents(c *gin.Context) {
	rows, err := database.DB.Query(selectSQL + ` ORDER BY created_at DESC`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()
	list := []models.Student{}
	for rows.Next() {
		if s, e := scan(rows); e == nil {
			list = append(list, s)
		}
	}
	c.JSON(http.StatusOK, list)
}

func GetStudent(c *gin.Context) {
	s, err := scan(database.DB.QueryRow(selectSQL+` WHERE id=$1`, c.Param("id")))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student not found"})
		return
	}
	c.JSON(http.StatusOK, s)
}

func GetMyRecord(c *gin.Context) {
	var sid string
	database.DB.QueryRow(`SELECT COALESCE(student_id,'') FROM users WHERE email=$1`, c.GetString("email")).Scan(&sid)
	if sid == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "No student record linked to your account"})
		return
	}
	s, err := scan(database.DB.QueryRow(selectSQL+` WHERE id=$1`, sid))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student record not found"})
		return
	}
	c.JSON(http.StatusOK, s)
}

func SubmitStudentForm(c *gin.Context) {
	var sid string
	database.DB.QueryRow(`SELECT COALESCE(student_id,'') FROM users WHERE email=$1`, c.GetString("email")).Scan(&sid)
	if sid == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No student ID linked to your account"})
		return
	}

	var f models.StudentFormInput
	if err := c.ShouldBindJSON(&f); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form data"})
		return
	}

	var count int
	database.DB.QueryRow(`SELECT COUNT(*) FROM students WHERE id=$1`, sid).Scan(&count)

	var err error
	if count > 0 {
		_, err = database.DB.Exec(
			`UPDATE students SET name=$1,dept=$2,course=$3,year=$4,dob=$5,gender=$6,address=$7,ec_name=$8,ec_number=$9 WHERE id=$10`,
			f.Name, f.Dept, f.Course, f.Year, f.Dob, f.Gender, f.Address, f.EcName, f.EcNumber, sid,
		)
	} else {
		_, err = database.DB.Exec(
			`INSERT INTO students (id,name,dept,course,year,dob,gender,address,ec_name,ec_number,status)
			 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Pending')`,
			sid, f.Name, f.Dept, f.Course, f.Year, f.Dob, f.Gender, f.Address, f.EcName, f.EcNumber,
		)
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save form: " + err.Error()})
		return
	}

	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, "student", "Submitted medical form")
	c.JSON(http.StatusOK, gin.H{"message": "Medical form submitted successfully"})
}

func UpdateMedical(c *gin.Context) {
	var m models.MedicalUpdate
	if err := c.ShouldBindJSON(&m); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid data"})
		return
	}
	res, err := database.DB.Exec(
		`UPDATE students SET bp=$1,height=$2,weight=$3,history=$4,allergies=$5,diagnosis=$6,status=$7 WHERE id=$8`,
		m.Bp, m.Height, m.Weight, m.History, m.Allergies, m.Diagnosis, m.Status, c.Param("id"),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if n, _ := res.RowsAffected(); n == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student not found"})
		return
	}
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, c.GetString("role"), "Updated medical record — student "+c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Medical record updated"})
}

func UpdateInfo(c *gin.Context) {
	var s models.Student
	if err := c.ShouldBindJSON(&s); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid data"})
		return
	}
	database.DB.Exec(
		`UPDATE students SET name=$1,dept=$2,course=$3,year=$4,dob=$5,gender=$6,address=$7,ec_name=$8,ec_number=$9 WHERE id=$10`,
		s.Name, s.Dept, s.Course, s.Year, s.Dob, s.Gender, s.Address, s.EcName, s.EcNumber, c.Param("id"),
	)
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, "admin", "Updated basic info — student "+c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Student info updated"})
}

func ArchiveStudent(c *gin.Context) {
	database.DB.Exec(`UPDATE students SET archived=TRUE WHERE id=$1`, c.Param("id"))
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, "admin", "Archived student "+c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Student archived"})
}

func UnarchiveStudent(c *gin.Context) {
	database.DB.Exec(`UPDATE students SET archived=FALSE WHERE id=$1`, c.Param("id"))
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, "admin", "Unarchived student "+c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Student unarchived"})
}

func DeleteStudent(c *gin.Context) {
	res, _ := database.DB.Exec(`DELETE FROM students WHERE id=$1`, c.Param("id"))
	if n, _ := res.RowsAffected(); n == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student not found"})
		return
	}
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, "admin", "Permanently deleted student "+c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Student deleted"})
}
