package handlers

import (
	"net/http"
	"strings"
	"time"

	"plsp-med/database"
	"plsp-med/middleware"
	"plsp-med/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

func Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email and password are required"})
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))

	var user models.User
	var hash string
	err := database.DB.QueryRow(
		`SELECT id, name, email, role,
		        COALESCE(student_id,''), COALESCE(title,''), COALESCE(initials,''),
		        password
		 FROM users WHERE email = $1`, email,
	).Scan(&user.ID, &user.Name, &user.Email, &user.Role,
		&user.StudentID, &user.Title, &user.Initials, &hash)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
		return
	}

	if err = bcrypt.CompareHashAndPassword([]byte(hash), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
		return
	}

	claims := &middleware.Claims{
		UserID: user.ID, Email: user.Email, Role: user.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(middleware.Secret())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not issue token"})
		return
	}

	addLog(user.Name, user.Role, "Logged in to the system")
	c.JSON(http.StatusOK, models.LoginResponse{Token: token, User: user})
}

func Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "studentNo, email, and password are required"})
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))

	var exists int
	database.DB.QueryRow(`SELECT COUNT(*) FROM users WHERE email=$1`, email).Scan(&exists)
	if exists > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "This email is already registered"})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to secure password"})
		return
	}

	initials := strings.ToUpper(string([]rune(req.StudentNo)[:1]))

	var id int
	err = database.DB.QueryRow(
		`INSERT INTO users (name,email,password,role,student_id,title,initials)
		 VALUES ($1,$2,$3,'student',$4,'Student',$5) RETURNING id`,
		req.StudentNo, email, string(hash), req.StudentNo, initials,
	).Scan(&id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create account"})
		return
	}

	addLog(req.StudentNo, "student", "Registered a new account")
	c.JSON(http.StatusCreated, gin.H{"message": "Account created successfully", "userId": id})
}

func Logout(c *gin.Context) {
	var name string
	database.DB.QueryRow(`SELECT name FROM users WHERE email=$1`, c.GetString("email")).Scan(&name)
	addLog(name, c.GetString("role"), "Logged out of the system")
	c.JSON(http.StatusOK, gin.H{"message": "Logged out"})
}

func GetMe(c *gin.Context) {
	var u models.User
	err := database.DB.QueryRow(
		`SELECT id,name,email,role,COALESCE(student_id,''),COALESCE(title,''),COALESCE(initials,'')
		 FROM users WHERE email=$1`, c.GetString("email"),
	).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &u.StudentID, &u.Title, &u.Initials)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	c.JSON(http.StatusOK, u)
}

// ── shared helper ─────────────────────────────────────────────────────────────
func addLog(name, role, activity string) {
	database.DB.Exec(`INSERT INTO logs (user_name,user_role,activity) VALUES ($1,$2,$3)`, name, role, activity)
}
