const entryForm = document.querySelector("#entryForm");
const personInput = document.querySelector("#person");
const dateInput = document.querySelector("#date");
const amountInput = document.querySelector("#amount");
const kindInput = document.querySelector("#kind");
const noteInput = document.querySelector("#note");
const calendarGrid = document.querySelector("#calendarGrid");
const monthLabel = document.querySelector("#monthLabel");
const prevMonthBtn = document.querySelector("#prevMonth");
const nextMonthBtn = document.querySelector("#nextMonth");
const notesList = document.querySelector("#notesList");
const filterPerson = document.querySelector("#filterPerson");
const clearAllBtn = document.querySelector("#clearAllBtn");
const totalSpent = document.querySelector("#totalSpent");
const totalOwed = document.querySelector("#totalOwed");
const totalSaved = document.querySelector("#totalSaved");
const leftToSpend = document.querySelector("#leftToSpend");
const noteCount = document.querySelector("#noteCount");
const goalForm = document.querySelector("#goalForm");
const goalNameInput = document.querySelector("#goalName");
const goalAmountInput = document.querySelector("#goalAmount");
const clearGoalBtn = document.querySelector("#clearGoalBtn");
const goalTitle = document.querySelector("#goalTitle");
const goalPercent = document.querySelector("#goalPercent");
const progressFill = document.querySelector("#progressFill");
const goalMessage = document.querySelector("#goalMessage");

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const today = new Date();
let visibleMonth = today.getMonth();
let visibleYear = today.getFullYear();
let entries = loadEntries();
let savingsGoal = loadSavingsGoal();

dateInput.value = toDateInputValue(today);

entryForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const entry = {
    id: String(Date.now()) + Math.random().toString(16).slice(2),
    person: personInput.value.trim(),
    date: dateInput.value,
    amount: Number(amountInput.value),
    kind: kindInput.value,
    note: noteInput.value.trim()
  };

  entries.push(entry);
  saveEntries();
  entryForm.reset();
  dateInput.value = entry.date;
  render();
});

prevMonthBtn.addEventListener("click", function() {
  visibleMonth -= 1;
  if (visibleMonth < 0) {
    visibleMonth = 11;
    visibleYear -= 1;
  }
  render();
});

nextMonthBtn.addEventListener("click", function() {
  visibleMonth += 1;
  if (visibleMonth > 11) {
    visibleMonth = 0;
    visibleYear += 1;
  }
  render();
});

filterPerson.addEventListener("change", renderNotes);

goalForm.addEventListener("submit", function(event) {
  event.preventDefault();

  savingsGoal = {
    name: goalNameInput.value.trim(),
    amount: Number(goalAmountInput.value)
  };

  saveSavingsGoal();
  goalForm.reset();
  renderGoal();
});

clearGoalBtn.addEventListener("click", function() {
  savingsGoal = null;
  saveSavingsGoal();
  renderGoal();
});

clearAllBtn.addEventListener("click", function() {
  if (entries.length === 0) {
    return;
  }

  const confirmed = confirm("Clear every money note from Pocket Planner?");
  if (confirmed) {
    entries = [];
    saveEntries();
    render();
  }
});

function render() {
  renderPersonFilter();
  renderCalendar();
  renderStats();
  renderGoal();
  renderNotes();
}

function renderPersonFilter() {
  const currentValue = filterPerson.value;
  const names = Array.from(new Set(entries.map(function(entry) {
    return entry.person;
  }))).sort();

  filterPerson.innerHTML = "";

  const everyoneOption = document.createElement("option");
  everyoneOption.value = "all";
  everyoneOption.textContent = "Everyone";
  filterPerson.appendChild(everyoneOption);

  names.forEach(function(name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    filterPerson.appendChild(option);
  });

  if (names.includes(currentValue)) {
    filterPerson.value = currentValue;
  } else {
    filterPerson.value = "all";
  }
}

function renderCalendar() {
  calendarGrid.innerHTML = "";
  const monthName = new Date(visibleYear, visibleMonth).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
  monthLabel.textContent = monthName;

  const firstDay = new Date(visibleYear, visibleMonth, 1).getDay();
  const daysInMonth = new Date(visibleYear, visibleMonth + 1, 0).getDate();

  for (let index = 0; index < firstDay; index += 1) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day-card empty";
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = visibleYear + "-" + String(visibleMonth + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    const dayEntries = entries.filter(function(entry) {
      return entry.date === dateKey;
    });
    const dayCard = document.createElement("div");
    dayCard.className = "day-card";

    const dayNumber = document.createElement("span");
    dayNumber.className = "day-number";
    dayNumber.textContent = day;
    dayCard.appendChild(dayNumber);

    if (dayEntries.length > 0) {
      const total = dayEntries.reduce(function(sum, entry) {
        return sum + entry.amount;
      }, 0);
      const totalLine = document.createElement("p");
      totalLine.className = "day-total";
      totalLine.textContent = moneyFormatter.format(total);
      dayCard.appendChild(totalLine);
    }

    dayEntries.slice(0, 3).forEach(function(entry) {
      const chip = document.createElement("button");
      chip.className = "calendar-chip " + entry.kind;
      chip.type = "button";
      chip.title = entry.person + ": " + entry.note;
      chip.textContent = entry.person + " " + moneyFormatter.format(entry.amount);
      chip.addEventListener("click", function() {
        filterPerson.value = entry.person;
        renderNotes();
        notesList.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      dayCard.appendChild(chip);
    });

    if (dayEntries.length > 3) {
      const moreLine = document.createElement("p");
      moreLine.className = "day-total";
      moreLine.textContent = "+" + (dayEntries.length - 3) + " more";
      dayCard.appendChild(moreLine);
    }

    calendarGrid.appendChild(dayCard);
  }
}

function renderStats() {
  const spent = totalForKind("spending");
  const owed = totalForKind("owed");
  const saved = totalForKind("saved");
  const remaining = saved - spent - owed;

  totalSpent.textContent = moneyFormatter.format(spent);
  totalOwed.textContent = moneyFormatter.format(owed);
  totalSaved.textContent = moneyFormatter.format(saved);
  leftToSpend.textContent = moneyFormatter.format(remaining);
  noteCount.textContent = entries.length;
}

function renderGoal() {
  const saved = totalForKind("saved");

  if (!savingsGoal) {
    goalTitle.textContent = "No goal yet";
    goalPercent.textContent = "0%";
    progressFill.style.width = "0%";
    goalMessage.textContent = "Create a goal, then add money as Saved to fill the bar.";
    return;
  }

  const target = savingsGoal.amount;
  const progress = Math.min((saved / target) * 100, 100);
  const left = Math.max(target - saved, 0);

  goalTitle.textContent = savingsGoal.name;
  goalPercent.textContent = Math.round(progress) + "%";
  progressFill.style.width = progress + "%";

  if (left === 0) {
    goalMessage.textContent = "Goal reached! You saved " + moneyFormatter.format(saved) + " for " + savingsGoal.name + ".";
  } else {
    goalMessage.textContent = moneyFormatter.format(saved) + " saved out of " + moneyFormatter.format(target) + ". " + moneyFormatter.format(left) + " to go.";
  }
}

function renderNotes() {
  notesList.innerHTML = "";
  const selectedPerson = filterPerson.value;
  const filteredEntries = entries
    .filter(function(entry) {
      return selectedPerson === "all" || entry.person === selectedPerson;
    })
    .sort(function(a, b) {
      return a.date.localeCompare(b.date);
    });

  if (filteredEntries.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "No notes yet. Add one above and your calendar will start filling up.";
    notesList.appendChild(emptyState);
    return;
  }

  filteredEntries.forEach(function(entry) {
    const card = document.createElement("article");
    card.className = "note-card " + entry.kind;

    const content = document.createElement("div");
    const title = document.createElement("p");
    title.className = "note-title";
    title.textContent = entry.person + ": " + entry.note;

    const meta = document.createElement("p");
    meta.className = "note-meta";
    meta.textContent = prettyDate(entry.date) + " - " + labelForKind(entry.kind) + " " + moneyFormatter.format(entry.amount);

    content.append(title, meta);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.title = "Delete note";
    deleteButton.textContent = "X";
    deleteButton.addEventListener("click", function() {
      entries = entries.filter(function(savedEntry) {
        return savedEntry.id !== entry.id;
      });
      saveEntries();
      render();
    });

    card.append(content, deleteButton);
    notesList.appendChild(card);
  });
}

function totalForKind(kind) {
  return entries
    .filter(function(entry) {
      return entry.kind === kind;
    })
    .reduce(function(sum, entry) {
      return sum + entry.amount;
    }, 0);
}

function labelForKind(kind) {
  if (kind === "owed") {
    return "Owes";
  }
  if (kind === "saved") {
    return "Saved";
  }
  return "Spent";
}

function prettyDate(dateString) {
  const parts = dateString.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function toDateInputValue(date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

function loadEntries() {
  const savedEntries = localStorage.getItem("pocket-planner-entries");
  return savedEntries ? JSON.parse(savedEntries) : [];
}

function saveEntries() {
  localStorage.setItem("pocket-planner-entries", JSON.stringify(entries));
}

function loadSavingsGoal() {
  const savedGoal = localStorage.getItem("pocket-planner-savings-goal");
  return savedGoal ? JSON.parse(savedGoal) : null;
}

function saveSavingsGoal() {
  if (savingsGoal) {
    localStorage.setItem("pocket-planner-savings-goal", JSON.stringify(savingsGoal));
  } else {
    localStorage.removeItem("pocket-planner-savings-goal");
  }
}

render();
