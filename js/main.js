/* =========================================================
   Riverbend Yoga Studio - main JavaScript
   1. Class finder: filter classes and save a favourite (services.html)
   2. Form validation with messages beside each field (events.html)
   3. localStorage: remembers the filter, favourite class,
      and contact details between visits and across pages
   ========================================================= */

/* ---------- Data ---------- */

// Keys used to save data in localStorage
const STORAGE_KEYS = {
  filter: "riverbend-class-filter",
  favourite: "riverbend-favourite-class",
  contact: "riverbend-contact-details"
};

// Array of filter options. Each "tag" matches the data-tags on a class card.
const classFilters = [
  { id: "all", label: "All classes", tag: "" },
  { id: "beginner", label: "New to yoga", tag: "beginner" },
  { id: "relax", label: "Relax and unwind", tag: "relax" },
  { id: "strength", label: "Build strength", tag: "strength" },
  { id: "joints", label: "Gentle on joints", tag: "joints" }
];

// Object of class names, keyed by the same ids used in the HTML and form
const classNames = {
  gentle: "Gentle Yoga",
  vinyasa: "Vinyasa Flow",
  restorative: "Restorative Yoga",
  chair: "Chair Yoga"
};

// Array of validation rules for the request form.
// Each rule checks one field and returns an error message, or "" if valid.
const validationRules = [
  {
    field: "full-name",
    check: function (value) {
      if (value === "") return "Please enter your full name.";
      if (value.length < 2) return "Your name must be at least 2 characters long.";
      if (!/^[A-Za-z][A-Za-z\s'.-]*$/.test(value)) {
        return "Please use letters only (spaces, hyphens and apostrophes are fine).";
      }
      return "";
    }
  },
  {
    field: "email",
    check: function (value) {
      if (value === "") return "Please enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        return "Please enter a valid email address, for example name@example.com.";
      }
      return "";
    }
  },
  {
    field: "phone",
    check: function (value) {
      if (value === "") return ""; // phone is optional
      const digits = value.replace(/\s/g, "");
      if (!/^[0-9]{10,15}$/.test(digits)) {
        return "Phone numbers should have 10 to 15 digits, using numbers only.";
      }
      return "";
    }
  },
  {
    field: "interest",
    check: function (value) {
      return value === "" ? "Please choose a class or workshop you are interested in." : "";
    }
  },
  {
    field: "experience",
    group: true,
    check: function (value) {
      return value === "" ? "Please tell us your experience level." : "";
    }
  },
  {
    field: "contact-method",
    group: true,
    check: function (value) {
      return value === "" ? "Please choose how you would like us to contact you." : "";
    }
  },
  {
    field: "message",
    check: function (value) {
      return value.length > 500 ? "Please keep your message under 500 characters." : "";
    }
  }
];

/* ---------- Storage helpers ---------- */

// Save a value as JSON. try/catch keeps the site working if storage is blocked.
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save data:", error);
  }
}

// Load a saved value, or return null if nothing is saved.
function loadData(key) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.warn("Could not load data:", error);
    return null;
  }
}

/* =========================================================
   1. CLASS FINDER (services.html)
   ========================================================= */

function setUpClassFinder() {
  const finder = document.getElementById("class-finder");
  if (!finder) return; // not on this page

  finder.hidden = false; // only show the finder when JavaScript is running
  createFilterButtons();
  addSaveButtons();

  // Restore the last filter and favourite from a previous visit
  const savedFilter = loadData(STORAGE_KEYS.filter) || "all";
  applyFilter(savedFilter);
  showFavourite(loadData(STORAGE_KEYS.favourite));
}

// Build one button for each item in the classFilters array
function createFilterButtons() {
  const container = document.getElementById("filter-buttons");

  classFilters.forEach(function (filter) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-button";
    button.textContent = filter.label;
    button.dataset.filter = filter.id;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", function () {
      applyFilter(filter.id);
      saveData(STORAGE_KEYS.filter, filter.id);
    });
    container.appendChild(button);
  });
}

// Show only the cards that match the chosen filter
function applyFilter(filterId) {
  const filter = classFilters.find(function (item) {
    return item.id === filterId;
  }) || classFilters[0];

  const cards = document.querySelectorAll("#class-cards article");
  let shownCount = 0;

  cards.forEach(function (card) {
    const tags = card.dataset.tags.split(" ");
    const matches = filter.tag === "" || tags.includes(filter.tag);
    card.hidden = !matches;
    if (matches) shownCount++;
  });

  updateFilterButtons(filter.id);
  updateFilterStatus(filter, shownCount);
}

// Highlight the active filter button
function updateFilterButtons(activeId) {
  document.querySelectorAll(".filter-button").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeId));
  });
}

// Tell the user how many classes match
function updateFilterStatus(filter, count) {
  const status = document.getElementById("filter-status");
  const word = count === 1 ? "class" : "classes";
  if (filter.id === "all") {
    status.textContent = "Showing all " + count + " " + word + ".";
  } else {
    status.textContent = "Showing " + count + " " + word + " for: " + filter.label + ".";
  }
}

// Add a "Save as my class" button to every class card
function addSaveButtons() {
  document.querySelectorAll("#class-cards article").forEach(function (card) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "save-button";
    button.dataset.class = card.dataset.class;
    button.addEventListener("click", function () {
      toggleFavourite(card.dataset.class);
    });
    card.appendChild(button);
  });
}

// Save the clicked class, or remove it if it was already saved
function toggleFavourite(classId) {
  const current = loadData(STORAGE_KEYS.favourite);
  if (current === classId) {
    localStorage.removeItem(STORAGE_KEYS.favourite);
    showFavourite(null);
  } else {
    saveData(STORAGE_KEYS.favourite, classId);
    showFavourite(classId);
  }
}

// Update every card and the message to show the saved class
function showFavourite(classId) {
  document.querySelectorAll("#class-cards article").forEach(function (card) {
    const isFavourite = card.dataset.class === classId;
    const button = card.querySelector(".save-button");
    card.classList.toggle("is-favourite", isFavourite);
    button.textContent = isFavourite ? "★ Saved as my class" : "☆ Save as my class";
    button.setAttribute("aria-pressed", String(isFavourite));
  });

  const status = document.getElementById("saved-status");
  if (classId && classNames[classId]) {
    status.innerHTML = "";
    status.append("Your saved class: " + classNames[classId] + ". ");
    const link = document.createElement("a");
    link.href = "events.html#request-form";
    link.textContent = "Request a spot";
    status.append(link);
  } else {
    status.textContent = "Tip: save a class and we will remember it for your next visit.";
  }
}

/* =========================================================
   2. FORM VALIDATION (events.html)
   ========================================================= */

function setUpForm() {
  const form = document.getElementById("request-form");
  if (!form) return; // not on this page

  // Turn off the browser's own pop-up messages so our clearer ones are used.
  // The HTML "required" attributes still work if JavaScript is switched off.
  form.noValidate = true;

  prefillForm();
  updateCharacterCount();

  form.addEventListener("submit", handleSubmit);

  // Re-check a field as soon as the user fixes it
  validationRules.forEach(function (rule) {
    getInputs(rule).forEach(function (input) {
      const eventName = rule.group || input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(eventName, function () {
        if (input.getAttribute("aria-invalid") === "true" || rule.group) {
          validateField(rule);
        }
      });
      input.addEventListener("blur", function () {
        if (input.value.trim() !== "" && !rule.group) validateField(rule);
      });
    });
  });

  document.getElementById("message").addEventListener("input", updateCharacterCount);
  form.addEventListener("reset", function () {
    validationRules.forEach(clearError);
    document.getElementById("form-status").textContent = "";
    setTimeout(updateCharacterCount, 0);
  });
}

// Return the input element(s) for a rule (radio groups have several)
function getInputs(rule) {
  if (rule.group) {
    return Array.from(document.querySelectorAll('input[name="' + rule.field + '"]'));
  }
  return [document.getElementById(rule.field)];
}

// Read the current value of a field or radio group
function getFieldValue(rule) {
  if (rule.group) {
    const checked = document.querySelector('input[name="' + rule.field + '"]:checked');
    return checked ? checked.value : "";
  }
  return document.getElementById(rule.field).value.trim();
}

// Check one field and show or clear its message. Returns true if valid.
function validateField(rule) {
  const message = rule.check(getFieldValue(rule));
  if (message) {
    showError(rule, message);
    return false;
  }
  clearError(rule);
  return true;
}

// Show an error message directly under the field
function showError(rule, message) {
  document.getElementById(rule.field + "-error").textContent = message;
  getInputs(rule).forEach(function (input) {
    input.setAttribute("aria-invalid", "true");
  });
}

function clearError(rule) {
  document.getElementById(rule.field + "-error").textContent = "";
  getInputs(rule).forEach(function (input) {
    input.removeAttribute("aria-invalid");
  });
}

// Check every rule; stop the form sending if anything is wrong
function handleSubmit(event) {
  event.preventDefault();
  const status = document.getElementById("form-status");
  let firstInvalid = null;

  validationRules.forEach(function (rule) {
    const valid = validateField(rule);
    if (!valid && !firstInvalid) firstInvalid = getInputs(rule)[0];
  });

  if (firstInvalid) {
    status.className = "form-status is-error";
    status.textContent = "Please correct the highlighted fields. Your other answers have been kept.";
    firstInvalid.focus();
    return;
  }

  saveContactDetails();
  showSuccess();
}

// Show a confirmation (there is no server, so nothing is sent)
function showSuccess() {
  const status = document.getElementById("form-status");
  const name = getFieldValue({ field: "full-name" }).split(" ")[0];
  const interest = document.getElementById("interest");
  const choice = interest.options[interest.selectedIndex].text;
  const method = getFieldValue({ field: "contact-method", group: true });
  const methodText = { email: "email", phone: "a phone call", text: "a text message" }[method];

  status.className = "form-status is-success";
  status.textContent = "Thank you, " + name + "! Your request for " + choice +
    " has been received. We will contact you by " + methodText +
    " within two working days. Your contact details are saved for next time.";
  status.scrollIntoView({ behavior: "smooth", block: "center" });

  document.getElementById("message").value = "";
  updateCharacterCount();
}

/* ---------- Form storage ---------- */

// Remember contact details so returning visitors do not retype them
function saveContactDetails() {
  const details = {
    name: getFieldValue({ field: "full-name" }),
    email: getFieldValue({ field: "email" }),
    phone: getFieldValue({ field: "phone" }),
    contactMethod: getFieldValue({ field: "contact-method", group: true })
  };
  saveData(STORAGE_KEYS.contact, details);
}

// Pre-fill saved contact details and the class saved on the Classes page
function prefillForm() {
  const details = loadData(STORAGE_KEYS.contact);
  if (details) {
    document.getElementById("full-name").value = details.name || "";
    document.getElementById("email").value = details.email || "";
    document.getElementById("phone").value = details.phone || "";
    const radio = document.querySelector(
      'input[name="contact-method"][value="' + details.contactMethod + '"]'
    );
    if (radio) radio.checked = true;
  }

  const favourite = loadData(STORAGE_KEYS.favourite);
  const select = document.getElementById("interest");
  if (favourite && select.querySelector('option[value="' + favourite + '"]')) {
    select.value = favourite;
  }

  if (details || favourite) {
    const status = document.getElementById("prefill-note");
    status.className = "form-status is-info";
    status.textContent = "Welcome back! We have filled in the details you saved last time. You can change them below.";
  }
}

// Live character counter for the message box
function updateCharacterCount() {
  const box = document.getElementById("message");
  const counter = document.getElementById("message-count");
  if (!box || !counter) return;
  counter.textContent = box.value.length + " / 500 characters";
}

/* ---------- Start ---------- */
setUpClassFinder();
setUpForm();
