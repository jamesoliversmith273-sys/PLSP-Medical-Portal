package main

import (
	"log"
	"net/http"
	"os"

	"plsp-med/database"
	"plsp-med/handlers"
	"plsp-med/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		log.Println("⚠  .env not found — reading from environment variables")
	}

	// Init DB
	database.Init()

	// Gin mode
	if os.Getenv("GIN_MODE") == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	// CORS
	origins := []string{"http://localhost:5173", "http://localhost:3000", "http://localhost:4173"}
	if v := os.Getenv("FRONTEND_URL"); v != "" {
		origins = append(origins, v)
	}
	r.Use(cors.New(cors.Config{
		AllowOrigins:     origins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	// ── Health ────────────────────────────────────────────────────────────────
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "app": "PLSP MED", "db": "PostgreSQL"})
	})

	// ── Public ────────────────────────────────────────────────────────────────
	r.POST("/api/auth/login",    handlers.Login)
	r.POST("/api/auth/register", handlers.Register)

	// ── Protected ─────────────────────────────────────────────────────────────
	api := r.Group("/api", middleware.Auth())
	{
		api.GET("/auth/me",      handlers.GetMe)
		api.POST("/auth/logout", handlers.Logout)

		// Stats
		api.GET("/stats", middleware.Role("doctor", "admin"), handlers.GetStats)

		// Students
		api.GET("/students",                 middleware.Role("doctor", "admin"), handlers.GetAllStudents)
		api.GET("/students/me",              middleware.Role("student"),          handlers.GetMyRecord)
		api.POST("/students/form",           middleware.Role("student"),          handlers.SubmitStudentForm)
		api.GET("/students/:id",             middleware.Role("doctor", "admin"),  handlers.GetStudent)
		api.PATCH("/students/:id/medical",   middleware.Role("doctor", "admin"),  handlers.UpdateMedical)
		api.PATCH("/students/:id/info",      middleware.Role("admin"),            handlers.UpdateInfo)
		api.PATCH("/students/:id/archive",   middleware.Role("admin"),            handlers.ArchiveStudent)
		api.PATCH("/students/:id/unarchive", middleware.Role("admin"),            handlers.UnarchiveStudent)
		api.DELETE("/students/:id",          middleware.Role("admin"),            handlers.DeleteStudent)

		// Doctors
		api.GET("/doctors",        middleware.Role("admin"), handlers.GetDoctors)
		api.POST("/doctors",       middleware.Role("admin"), handlers.AddDoctor)
		api.DELETE("/doctors/:id", middleware.Role("admin"), handlers.DeleteDoctor)

		// Logs
		api.GET("/logs", middleware.Role("admin"), handlers.GetLogs)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("🚀  PLSP MED API  →  http://localhost:%s", port)
	r.Run(":" + port)
}
