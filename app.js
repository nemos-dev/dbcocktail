const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const drinksContainer = document.getElementById("drinksContainer");
const statusText = document.getElementById("status");
const resultsInfo = document.getElementById("resultsInfo");

const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");
const tagButtons = document.querySelectorAll(".tag-btn");

let allDrinks = [];
let filteredDrinks = [];

/**
 * API dan barcha ichimliklarni a-z bo'yicha yuklab olamiz.
 * search.php?f=a ... search.php?f=z
 */
async function loadAllCocktails() {
  try {
    statusText.textContent = "Loading all cocktails...";
    resultsInfo.textContent = "";
    drinksContainer.innerHTML = "";

    const letters = "abcdefghijklmnopqrstuvwxyz".split("");

    const requests = letters.map(letter =>
      fetch(`https://www.thecocktaildb.com/api/json/v1/1/search.php?f=${letter}`)
        .then(res => res.json())
        .then(data => data.drinks || [])
    );

    const results = await Promise.all(requests);
    const merged = results.flat();

    // id bo'yicha duplicate bo'lsa olib tashlaymiz
    const uniqueMap = new Map();
    merged.forEach(drink => {
      uniqueMap.set(drink.idDrink, drink);
    });

    allDrinks = [...uniqueMap.values()];
    filteredDrinks = [...allDrinks];

    statusText.textContent = "Cocktails loaded successfully";
    resultsInfo.textContent = `${allDrinks.length} ta ichimlik yuklandi`;

    renderDrinks(filteredDrinks.slice(0, 60));
  } catch (error) {
    console.error("Load error:", error);
    statusText.textContent = "Ma'lumotlarni yuklashda xatolik yuz berdi.";
    resultsInfo.textContent = "";
    drinksContainer.innerHTML = `<div class="empty">Server bilan ulanishda xatolik</div>`;
  }
}

/**
 * Ichimlikning ingredientlarini bitta stringga yig'ish
 */
function getIngredientsText(drink) {
  const parts = [];

  for (let i = 1; i <= 15; i++) {
    const ingredient = drink[`strIngredient${i}`];
    const measure = drink[`strMeasure${i}`];

    if (ingredient && ingredient.trim()) {
      parts.push(`${measure ? measure.trim() + " " : ""}${ingredient.trim()}`);
    }
  }

  return parts.join(", ");
}

/**
 * Ichimlik bo'yicha qidiruv matnini tayyorlash
 */
function buildSearchText(drink) {
  return [
    drink.strDrink || "",
    drink.strCategory || "",
    drink.strAlcoholic || "",
    drink.strGlass || "",
    drink.strInstructions || "",
    getIngredientsText(drink)
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Qisman yozuvlar uchun local filter
 * "lem" -> lemon bor narsalarni ham topadi
 */
function searchDrinks(query) {
  const q = query.trim().toLowerCase();

  if (!q) {
    filteredDrinks = [...allDrinks];
    resultsInfo.textContent = `${allDrinks.length} ta ichimlik`;
    renderDrinks(filteredDrinks.slice(0, 60));
    return;
  }

  filteredDrinks = allDrinks.filter(drink => {
    const text = buildSearchText(drink);
    return text.includes(q);
  });

  // eng moslarini oldinga chiqarish
  filteredDrinks.sort((a, b) => {
    const aName = (a.strDrink || "").toLowerCase();
    const bName = (b.strDrink || "").toLowerCase();
    const aIng = getIngredientsText(a).toLowerCase();
    const bIng = getIngredientsText(b).toLowerCase();

    const aScore =
      (aName.startsWith(q) ? 40 : 0) +
      (aName.includes(q) ? 25 : 0) +
      (aIng.includes(q) ? 15 : 0);

    const bScore =
      (bName.startsWith(q) ? 40 : 0) +
      (bName.includes(q) ? 25 : 0) +
      (bIng.includes(q) ? 15 : 0);

    return bScore - aScore;
  });

  resultsInfo.textContent = `"${query}" bo‘yicha ${filteredDrinks.length} ta natija topildi`;
  renderDrinks(filteredDrinks.slice(0, 100));
}

/**
 * Kartalarni chiqarish
 */
function renderDrinks(drinks) {
  if (!drinks.length) {
    drinksContainer.innerHTML = `<div class="empty">Hech narsa topilmadi</div>`;
    return;
  }

  drinksContainer.innerHTML = drinks.map(drink => {
    const ingredientsPreview = getIngredientsPreview(drink);

    return `
      <div class="card">
        <img src="${drink.strDrinkThumb}" alt="${escapeHtml(drink.strDrink)}">
        <div class="card-body">
          <h3>${escapeHtml(drink.strDrink || "Unknown drink")}</h3>
          <p class="info-line"><span class="highlight">Category:</span> ${escapeHtml(drink.strCategory || "Unknown")}</p>
          <p class="info-line"><span class="highlight">Type:</span> ${escapeHtml(drink.strAlcoholic || "Unknown")}</p>
          <p class="info-line"><span class="highlight">Glass:</span> ${escapeHtml(drink.strGlass || "Unknown")}</p>
          <p class="info-line"><span class="highlight">Ingredients:</span> ${escapeHtml(ingredientsPreview)}</p>
          <button data-id="${drink.idDrink}">More info</button>
        </div>
      </div>
    `;
  }).join("");

  drinksContainer.querySelectorAll("button[data-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const drink = allDrinks.find(item => item.idDrink === id);
      if (drink) showDetails(drink);
    });
  });
}

function getIngredientsPreview(drink) {
  const ingredients = [];

  for (let i = 1; i <= 15; i++) {
    const ingredient = drink[`strIngredient${i}`];
    if (ingredient && ingredient.trim()) {
      ingredients.push(ingredient.trim());
    }
  }

  if (!ingredients.length) return "No ingredients";

  return ingredients.slice(0, 4).join(", ") + (ingredients.length > 4 ? "..." : "");
}

/**
 * Modal detail
 */
function showDetails(drink) {
  const ingredients = [];

  for (let i = 1; i <= 15; i++) {
    const ingredient = drink[`strIngredient${i}`];
    const measure = drink[`strMeasure${i}`];

    if (ingredient && ingredient.trim()) {
      ingredients.push(`${measure ? measure.trim() + " " : ""}${ingredient.trim()}`);
    }
  }

  modalBody.innerHTML = `
    <div class="modal-grid">
      <div>
        <img src="${drink.strDrinkThumb}" alt="${escapeHtml(drink.strDrink)}">
      </div>
      <div>
        <h2 class="modal-title">${escapeHtml(drink.strDrink || "Unknown drink")}</h2>
        <p class="modal-text"><strong>Category:</strong> ${escapeHtml(drink.strCategory || "Unknown")}</p>
        <p class="modal-text"><strong>Type:</strong> ${escapeHtml(drink.strAlcoholic || "Unknown")}</p>
        <p class="modal-text"><strong>Glass:</strong> ${escapeHtml(drink.strGlass || "Unknown")}</p>
        <p class="modal-text"><strong>Instructions:</strong> ${escapeHtml(drink.strInstructions || "No instructions")}</p>
        <p class="modal-text"><strong>IBA:</strong> ${escapeHtml(drink.strIBA || "—")}</p>
        <p class="modal-text"><strong>Tags:</strong> ${escapeHtml(drink.strTags || "—")}</p>

        <h3 style="margin-top: 16px;">Ingredients</h3>
        <ul class="ingredients-list">
          ${ingredients.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function handleSearch() {
  searchDrinks(searchInput.value);
}

searchBtn.addEventListener("click", handleSearch);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    handleSearch();
  }
});

searchInput.addEventListener("input", () => {
  searchDrinks(searchInput.value);
});

tagButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    searchInput.value = btn.dataset.value;
    searchDrinks(btn.dataset.value);
  });
});

closeModal.addEventListener("click", () => {
  modal.classList.add("hidden");
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.classList.add("hidden");
  }
});

loadAllCocktails();