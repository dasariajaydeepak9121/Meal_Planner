const initialDayData = [
  { day: "MON", meals: [{ name: "Avocado toast & poached eggs", type: "Breakfast", time: "15 min", calories: "320 cal", emoji: "🍳", cover: "peach" }] },
  { day: "TUE", meals: [{ name: "Green goddess grain bowl", type: "Lunch", time: "25 min", calories: "410 cal", emoji: "🥗", cover: "green" }] },
  { day: "WED", meals: [{ name: "Creamy tomato gnocchi", type: "Dinner", time: "30 min", calories: "520 cal", emoji: "🍝", cover: "pink" }] },
  { day: "THU", meals: [{ name: "Lemon ricotta pancakes", type: "Breakfast", time: "20 min", calories: "360 cal", emoji: "🥞", cover: "lilac" }] },
  { day: "FRI", meals: [{ name: "Crispy salmon rice bowl", type: "Dinner", time: "25 min", calories: "480 cal", emoji: "🍣", cover: "yellow" }] },
  { day: "SAT", meals: [{ name: "Rainbow crunch wraps", type: "Lunch", time: "20 min", calories: "390 cal", emoji: "🌯", cover: "blue" }] },
  { day: "SUN", meals: [{ name: "Sunday pesto pasta", type: "Dinner", time: "35 min", calories: "540 cal", emoji: "🍜", cover: "salmon" }] },
];
const weeklyPlans = new Map([[0, initialDayData]]);
let dayData = initialDayData;

const mealGrid = document.querySelector("#meal-grid");
const modal = document.querySelector("#meal-modal");
const mealForm = document.querySelector("#meal-form");
const mealDaySelect = document.querySelector("#meal-day");
const toast = document.querySelector("#toast");
const weekLabel = document.querySelector("#week-label");
const groceryItems = [...document.querySelectorAll(".grocery-item input")];
const baseMonday = new Date();
baseMonday.setHours(0, 0, 0, 0);
baseMonday.setDate(baseMonday.getDate() - ((baseMonday.getDay() + 6) % 7));
let weekOffset = 0;
let mealFilter = "All meals";
let toastTimer;

function renderMeals() {
  const fragment = document.createDocumentFragment();
  dayData.forEach((item, index) => {
    const card = document.createElement("article");
    const date = new Date(baseMonday);
    date.setDate(baseMonday.getDate() + (weekOffset * 7) + index);
    card.className = `day-card meal-card${date.toDateString() === new Date().toDateString() ? " today" : ""}`;
    const header = document.createElement("div");
    header.className = "day-header";
    header.innerHTML = `<span class="day-name">${item.day}</span><span class="day-number">${date.getDate()}</span>`;
    card.append(header);

    if (item.meals.length) {
      item.meals.forEach((meal, mealIndex) => {
        const entry = document.createElement("div");
        entry.className = "meal-entry";
        entry.dataset.type = meal.type;
        if (mealIndex === 0) {
          const cover = document.createElement("div");
          cover.className = `meal-cover cover-${meal.cover}`;
          const emoji = document.createElement("span");
          emoji.className = "meal-emoji";
          emoji.setAttribute("aria-hidden", "true");
          emoji.textContent = meal.emoji;
          cover.append(emoji);
          entry.append(cover);
        }

        const type = document.createElement("p");
        type.className = "meal-type";
        type.innerHTML = `<span class="meal-type-dot"></span>${meal.type}`;
        entry.append(type);

        const title = document.createElement("p");
        title.className = mealIndex === 0 ? "meal-title" : "meal-title extra-meal-title";
        title.textContent = meal.name;
        entry.append(title);

        if (mealIndex === 0) {
          const meta = document.createElement("div");
          meta.className = "meal-meta";
          meta.innerHTML = `<span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>${meal.time}</span><span>${meal.calories}</span>`;
          entry.append(meta);
        } else {
          const time = document.createElement("span");
          time.className = "extra-meal-time";
          time.textContent = meal.time;
          entry.append(time);
        }
        if (mealFilter !== "All meals" && meal.type !== mealFilter) entry.classList.add("is-hidden");
        card.append(entry);
      });

      if (item.meals.length < 3) {
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "add-another-meal";
        addButton.textContent = "+ Add meal";
        addButton.addEventListener("click", () => openModal(index));
        card.append(addButton);
      }
    } else {
      const empty = document.createElement("div");
      empty.className = "empty-meal";
      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.innerHTML = '<span class="empty-plus">+</span><span>Plan a meal</span>';
      addButton.addEventListener("click", () => openModal(index));
      empty.append(addButton);
      card.append(empty);
    }

    if (mealFilter !== "All meals" && !item.meals.some(meal => meal.type === mealFilter)) card.classList.add("is-hidden");
    fragment.append(card);
  });
  mealGrid.replaceChildren(fragment);
  mealDaySelect.replaceChildren(...dayData.map((item, index) => {
    const date = new Date(baseMonday);
    date.setDate(baseMonday.getDate() + (weekOffset * 7) + index);
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${capitalize(item.day.toLowerCase())}, ${date.getDate()}`;
    return option;
  }));
  const total = dayData.reduce((sum, item) => sum + item.meals.length, 0);
  document.querySelector("#meal-total").textContent = String(total);
  document.querySelector("#meal-progress").style.width = `${Math.round(total / 21 * 100)}%`;
  updateMealTypeOptions();
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function openModal(dayIndex) {
  if (Number.isInteger(dayIndex)) {
    if (!dayData[dayIndex] || dayData[dayIndex].meals.length >= 3) {
      showToast("That day already has all three meals planned");
      return;
    }
    mealDaySelect.value = String(dayIndex);
  } else {
    const firstAvailable = dayData.findIndex(item => item.meals.length < 3);
    if (firstAvailable === -1) {
      showToast("Your week is fully planned. Choose another week to add a meal");
      return;
    }
    mealDaySelect.value = String(firstAvailable);
  }
  updateMealTypeOptions();
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.querySelector("#meal-name").focus();
}

function updateMealTypeOptions() {
  const selectedDay = dayData[Number(mealDaySelect.value)];
  if (!selectedDay) return;
  const typeSelect = mealForm.elements.type;
  [...typeSelect.options].forEach(option => {
    option.disabled = selectedDay.meals.some(meal => meal.type === option.value);
  });
  const firstAvailable = [...typeSelect.options].find(option => !option.disabled);
  if (firstAvailable) typeSelect.value = firstAvailable.value;
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function updateWeek(offset) {
  weekOffset = offset;
  if (!weeklyPlans.has(offset)) {
    weeklyPlans.set(offset, ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map(day => ({ day, meals: [] })));
  }
  dayData = weeklyPlans.get(offset);
  const start = new Date(baseMonday);
  start.setDate(baseMonday.getDate() + (offset * 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const monthDay = { month: "short", day: "numeric" };
  const startText = new Intl.DateTimeFormat("en-US", monthDay).format(start);
  const endText = new Intl.DateTimeFormat("en-US", monthDay).format(end);
  weekLabel.textContent = `${startText} – ${endText}, ${end.getFullYear()}`;
  renderMeals();
}

document.querySelector("#open-meal-modal").addEventListener("click", () => openModal());
document.querySelector("#close-meal-modal").addEventListener("click", closeModal);
mealDaySelect.addEventListener("change", updateMealTypeOptions);
modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("open")) closeModal();
});

mealForm.addEventListener("submit", event => {
  event.preventDefault();
  const formData = new FormData(mealForm);
  const name = String(formData.get("meal")).trim();
  const selectedDay = dayData[Number(formData.get("day"))];
  if (!name || !selectedDay) return;
  if (selectedDay.meals.length >= 3) {
    showToast("That day already has all three meals planned");
    return;
  }
  const type = String(formData.get("type"));
  if (selectedDay.meals.some(meal => meal.type === type)) {
    showToast(`You already planned ${type.toLowerCase()} for that day`);
    return;
  }
  selectedDay.meals.push({
    name,
    type,
    time: String(formData.get("time")),
    calories: "New recipe",
    emoji: "🍽️",
    cover: "green",
  });
  renderMeals();
  closeModal();
  mealForm.reset();
  showToast(`${name} added to your week`);
});

document.querySelector("#previous-week").addEventListener("click", () => updateWeek(weekOffset - 1));
document.querySelector("#next-week").addEventListener("click", () => updateWeek(weekOffset + 1));
document.querySelector("#this-week").addEventListener("click", () => updateWeek(0));

document.querySelector("#filter-button").addEventListener("click", () => {
  const filters = ["All meals", "Breakfast", "Lunch", "Dinner"];
  mealFilter = filters[(filters.indexOf(mealFilter) + 1) % filters.length];
  document.querySelector("#filter-label").textContent = mealFilter;
  renderMeals();
});

function updateGroceryProgress() {
  const checked = groceryItems.filter(input => input.checked).length;
  document.querySelector("#grocery-progress-label").textContent = `${checked} of ${groceryItems.length} picked up`;
  document.querySelector("#grocery-progress-bar").style.width = `${checked / groceryItems.length * 100}%`;
  document.querySelector(".grocery-count").textContent = String(groceryItems.length - checked);
}
groceryItems.forEach(input => input.addEventListener("change", updateGroceryProgress));

document.querySelector("#view-list").addEventListener("click", () => {
  document.querySelector("#grocery-items").scrollIntoView({ behavior: "smooth", block: "center" });
  showToast("Your shopping list is ready to go");
});
document.querySelector("#try-veggie-meal").addEventListener("click", () => {
  const emptyIndex = dayData.findIndex(item => item.meals.length < 3 && !item.meals.some(meal => meal.type === "Lunch"));
  if (emptyIndex !== -1) {
    dayData[emptyIndex].meals.push({
      name: "Roasted veggie grain bowl",
      type: "Lunch",
      time: "25 min",
      calories: "420 cal",
      emoji: "🥙",
      cover: "green",
    });
    mealFilter = "All meals";
    document.querySelector("#filter-label").textContent = mealFilter;
    renderMeals();
    showToast("A veggie meal was added to your plan");
  } else {
    showToast("A lunch is already planned for every day this week");
  }
});
document.querySelector("#share-button").addEventListener("click", async () => {
  try {
    if (navigator.share) {
      await navigator.share({ title: "My Sage & Spoon meal plan", text: "Here's what's cooking this week!" });
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Meal planner link copied to clipboard");
    } else {
      showToast("Your meal plan is ready to share");
    }
  } catch (error) {
    if (error.name !== "AbortError") showToast("Couldn’t share your plan right now");
  }
});
document.querySelectorAll("[data-toast]").forEach(button => {
  button.addEventListener("click", () => showToast(button.dataset.toast));
});
document.querySelectorAll("[data-nav]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showToast(`${link.dataset.nav} is coming to your kitchen soon`);
  });
});

updateWeek(0);
