// Owner: A. Same rules as validateRegister() in backend/pkg/handlers/auth.go.
//
// These run in the browser only to show the error before a round trip. The
// backend checks everything again, because anyone can call /api/register with
// curl and skip this page. If you change a rule, change it in both places.

export const MIN_AGE = 13;

// <input type="email"> accepts "a@a", so we check the domain ourselves:
// something@label.label..., labels of letters/digits/hyphens (not at the
// start or end), and a last label (".com", ".gr") of 2+ letters.
const EMAIL_RE = /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

export function isValidEmail(email) {
  return EMAIL_RE.test(email.trim());
}

// \p{Lu} = any uppercase letter (also Greek, like Go's unicode.IsUpper),
// \p{Nd} = any digit. A symbol is anything that is not a letter, a digit or
// whitespace. The "u" flag turns on these Unicode classes.
export function passwordProblem(password) {
  if (password.length < 8 || password.length > 72) {
    return "Password must be 8 to 72 characters.";
  }
  const hasUpper = /\p{Lu}/u.test(password);
  const hasDigit = /\p{Nd}/u.test(password);
  const hasSymbol = /[^\p{L}\p{Nd}\s]/u.test(password);
  if (!hasUpper || !hasDigit || !hasSymbol) {
    return "Password must contain at least one uppercase letter, one number and one symbol.";
  }
  return ""; // no problem
}

// Date as YYYY-MM-DD in the user's local time. (toISOString() would give
// the UTC date, which is "tomorrow" late at night.)
function formatLocal(d) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function todayLocal() {
  return formatLocal(new Date());
}

// The latest birth date allowed: exactly MIN_AGE years before today. Used as
// the date picker's max, and for the check below. YYYY-MM-DD strings sort
// like dates, so they can be compared with <= directly.
export function latestAllowedBirthDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - MIN_AGE);
  return formatLocal(d);
}

export function isOldEnough(dateOfBirth) {
  return dateOfBirth <= latestAllowedBirthDate();
}