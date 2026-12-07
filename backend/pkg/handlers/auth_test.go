package handlers

import (
	"bytes"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"social-network/pkg/utils"
)

// These cases are rejected before the database is touched, so a Handler with
// no DB is enough.
func TestRegisterRejectsBeforeDB(t *testing.T) {
	h := &Handler{}

	// 1. Body over 6 MB -> 413
	var big bytes.Buffer
	mw := multipart.NewWriter(&big)
	fw, _ := mw.CreateFormFile("avatar", "a.png")
	fw.Write(make([]byte, utils.MaxUploadBody+1))
	mw.Close()
	r := httptest.NewRequest(http.MethodPost, "/api/register", &big)
	r.Header.Set("Content-Type", mw.FormDataContentType())
	w := httptest.NewRecorder()
	h.Register(w, r)
	if w.Code != http.StatusRequestEntityTooLarge {
		t.Errorf("oversized body: got %d, want 413", w.Code)
	}

	// 2. JSON instead of multipart -> 400
	r = httptest.NewRequest(http.MethodPost, "/api/register", strings.NewReader(`{"email":"a@b.c"}`))
	r.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	h.Register(w, r)
	if w.Code != http.StatusBadRequest {
		t.Errorf("json body: got %d, want 400", w.Code)
	}

	// 3. Missing required field -> 400 with the field named, in our error shape
	var body bytes.Buffer
	mw = multipart.NewWriter(&body)
	mw.WriteField("email", "maria@example.com")
	mw.Close()
	r = httptest.NewRequest(http.MethodPost, "/api/register", &body)
	r.Header.Set("Content-Type", mw.FormDataContentType())
	w = httptest.NewRecorder()
	h.Register(w, r)
	if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), `{"error":"password is required"}`) {
		t.Errorf("missing password: got %d %s", w.Code, w.Body.String())
	}
}

func validForm() url.Values {
	return url.Values{
		"email":         {"  Maria@Example.com "},
		"password":      {"Secret123!"},
		"first_name":    {" Γιάννης "},
		"last_name":     {"Papadopoulos"},
		"date_of_birth": {"2001-04-17"},
	}
}

func TestValidateRegisterValid(t *testing.T) {
	in, err := validateRegister(validForm())
	if err != nil {
		t.Fatal(err)
	}
	if in.Email != "maria@example.com" {
		t.Errorf("email not normalised: %q", in.Email)
	}
	if in.FirstName != "Γιάννης" {
		t.Errorf("first_name not trimmed: %q", in.FirstName)
	}
	if in.Nickname != nil || in.AboutMe != nil {
		t.Errorf("missing optional fields should be nil")
	}
}

func TestValidateRegisterOptionalFields(t *testing.T) {
	f := validForm()
	f.Set("nickname", "  mpap ")
	f.Set("about_me", "   ") // blank counts as not given
	in, err := validateRegister(f)
	if err != nil {
		t.Fatal(err)
	}
	if in.Nickname == nil || *in.Nickname != "mpap" {
		t.Errorf("nickname = %v", in.Nickname)
	}
	if in.AboutMe != nil {
		t.Errorf("blank about_me should be nil")
	}
}

func TestValidateRegisterErrors(t *testing.T) {
	cases := []struct {
		field, value, wantErr string
	}{
		{"email", "", "email is required"},
		{"email", "not-an-email", "email is invalid"},
		{"email", "Maria <maria@example.com>", "email is invalid"},
		{"email", "a@a", "email is invalid"},            // no dot in the domain
		{"email", "a@a.", "email is invalid"},           // empty last label
		{"email", "a@.com", "email is invalid"},         // empty first label
		{"email", "a@a.c", "email is invalid"},          // TLD too short
		{"email", "a@a.c0m", "email is invalid"},        // TLD must be letters
		{"email", "a@-ex.com", "email is invalid"},      // label starts with "-"
		{"email", "a@ex_ample.com", "email is invalid"}, // "_" not allowed in a domain
		{"password", "", "password is required"},
		{"password", "Sh0rt!", "password must be 8 to 72 characters"},
		{"password", "A1!" + strings.Repeat("a", 70), "password must be 8 to 72 characters"},
		{"password", "secret123!", errWeakPassword}, // no uppercase
		{"password", "Secretabc!", errWeakPassword}, // no number
		{"password", "Secret1234", errWeakPassword}, // no symbol
		{"password", "Secret 123", errWeakPassword}, // a space is not a symbol
		{"first_name", "   ", "first_name is required"},
		{"last_name", strings.Repeat("x", 51), "last_name is too long"},
		{"date_of_birth", "", "date_of_birth is required"},
		{"date_of_birth", "17/04/2001", "date_of_birth must be a date in YYYY-MM-DD format"},
		{"date_of_birth", "2001-02-30", "date_of_birth must be a date in YYYY-MM-DD format"},
		{"date_of_birth", "2999-01-01", "date_of_birth must be a real date in the past"},
		// 12 years old (computed from today, so the test never goes stale)
		{"date_of_birth", time.Now().AddDate(-12, 0, 0).Format("2006-01-02"), errTooYoung},
		// turns 13 tomorrow: still too young
		{"date_of_birth", time.Now().AddDate(-13, 0, 1).Format("2006-01-02"), errTooYoung},
		{"nickname", strings.Repeat("n", 31), "nickname is too long"},
		{"about_me", strings.Repeat("a", 501), "about_me is too long"},
	}
	for _, c := range cases {
		f := validForm()
		f.Set(c.field, c.value)
		_, err := validateRegister(f)
		if err == nil || err.Error() != c.wantErr {
			t.Errorf("%s=%q: got %v, want %q", c.field, c.value, err, c.wantErr)
		}
	}
}

// Inputs that must still be ACCEPTED, so the new rules aren't too strict.
func TestValidateRegisterAcceptsGoodValues(t *testing.T) {
	cases := []struct{ field, value string }{
		{"email", "maria@example.com"},
		{"email", "maria.p+test@mail.example.co.uk"},
		{"email", "giannis@my-site.gr"},
		{"password", "Secret123!"},
		{"password", "Ωmega_2026"},                    // Greek capital counts as uppercase
		{"password", "Pass word 1#"},                  // spaces are allowed, just not as the symbol
		{"password", "A1!" + strings.Repeat("a", 69)}, // exactly 72
		// exactly 13 today
		{"date_of_birth", time.Now().AddDate(-13, 0, 0).Format("2006-01-02")},
	}
	for _, c := range cases {
		f := validForm()
		f.Set(c.field, c.value)
		if _, err := validateRegister(f); err != nil {
			t.Errorf("%s=%q should be valid: %v", c.field, c.value, err)
		}
	}
}

func TestValidateRegisterCountsCharactersNotBytes(t *testing.T) {
	f := validForm()
	f.Set("first_name", strings.Repeat("Ω", 50)) // 50 characters, 100 bytes
	if _, err := validateRegister(f); err != nil {
		t.Fatalf("50 Greek characters should be allowed: %v", err)
	}
}
