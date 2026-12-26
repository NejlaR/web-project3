// Capture submissions before the dynamically loaded dashboard handlers run.
function validationMessage(field) {
  const value = field.value;
  if (field.required && !value.trim()) return "Enter a value other than spaces.";
  if (!value) return "";
  const bytes = new TextEncoder().encode(value).length;
  if (field.name === "password" && (bytes < 8 || bytes > 72)) {
    return "Password must contain between 8 and 72 bytes.";
  }
  if (field.name === "email" && (bytes > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
    return "Enter a valid email address.";
  }
  if (["description", "comment"].includes(field.name) && bytes > 65535) {
    return "Text must not exceed 65535 bytes.";
  }
  return "";
}

document.addEventListener("submit", event => {
  const form = event.target;
  for (const field of form.querySelectorAll("input, textarea, select")) {
    if (!field.willValidate) continue;
    field.setCustomValidity(validationMessage(field));
    if (!field.reportValidity()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      field.setCustomValidity("");
      return;
    }
  }
}, true);
