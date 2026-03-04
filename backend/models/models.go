package models

// ── Auth ──────────────────────────────────────────────────────────────────────

type User struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	Role      string `json:"role"`
	StudentID string `json:"studentId,omitempty"`
	Title     string `json:"title,omitempty"`
	Initials  string `json:"initials,omitempty"`
}

type LoginRequest struct {
	Email    string `json:"email"    binding:"required"`
	Password string `json:"password" binding:"required"`
}

type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type RegisterRequest struct {
	StudentNo string `json:"studentNo" binding:"required"`
	Email     string `json:"email"     binding:"required"`
	Password  string `json:"password"  binding:"required"`
}

// ── Students ──────────────────────────────────────────────────────────────────

type Student struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Dept      string `json:"dept"`
	Course    string `json:"course"`
	Year      string `json:"year"`
	Dob       string `json:"dob"`
	Gender    string `json:"gender"`
	Address   string `json:"address"`
	EcName    string `json:"ecName"`
	EcNumber  string `json:"ecNumber"`
	Bp        string `json:"bp"`
	Height    string `json:"height"`
	Weight    string `json:"weight"`
	History   string `json:"history"`
	Allergies string `json:"allergies"`
	Diagnosis string `json:"diagnosis"`
	Status    string `json:"status"`
	Archived  bool   `json:"archived"`
	CreatedAt string `json:"createdAt,omitempty"`
	UpdatedAt string `json:"updatedAt,omitempty"`
}

type StudentFormInput struct {
	Name     string `json:"name"`
	Dept     string `json:"dept"`
	Course   string `json:"course"`
	Year     string `json:"year"`
	Dob      string `json:"dob"`
	Gender   string `json:"gender"`
	Address  string `json:"address"`
	EcName   string `json:"ecName"`
	EcNumber string `json:"ecNumber"`
}

type MedicalUpdate struct {
	Bp        string `json:"bp"`
	Height    string `json:"height"`
	Weight    string `json:"weight"`
	History   string `json:"history"`
	Allergies string `json:"allergies"`
	Diagnosis string `json:"diagnosis"`
	Status    string `json:"status"`
}

// ── Doctors ───────────────────────────────────────────────────────────────────

type AddDoctorRequest struct {
	Name  string `json:"name"  binding:"required"`
	Email string `json:"email" binding:"required"`
}

// ── Logs / Stats ──────────────────────────────────────────────────────────────

type Log struct {
	ID       int    `json:"id"`
	UserName string `json:"name"`
	UserRole string `json:"role"`
	Activity string `json:"activity"`
	Date     string `json:"date"`
	Time     string `json:"time"`
}

type Stats struct {
	TotalStudents    int `json:"totalStudents"`
	CompletedRecords int `json:"completedRecords"`
	PendingCheckups  int `json:"pendingCheckups"`
	TotalDoctors     int `json:"totalDoctors"`
	TotalAdmins      int `json:"totalAdmins"`
	ActiveStaff      int `json:"activeStaff"`
}
