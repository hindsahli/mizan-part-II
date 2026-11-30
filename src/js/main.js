import { state, catalogue } from "./state.js";
import {
  fetchCurrentPrices,
  goldHistory,
  silverHistory,
  fetchExchangeRates,
  getArticles,
  createArticle,
  createArticle,
  getArticle,
  updateArticle,
  updateArticlePartially,
} from "./api.js";
import {
  render,
  renderMetalEstimation,
  renderChart,
  renderCatalogue,
} from "./render.js";
import {
  toGram,
  goldWeekPrices,
  goldMonthPrices,
  silverWeekPrices,
  silverMonthPrices,
} from "./calculator.js";
import { saveCurrency, loadCurrency } from "./storage.js";

const estimatorForm = document.getElementById("estimator-form");
const currencySelect = document.getElementById("currency-select");
const historyMetal = document.getElementById("history-metal");
const history7Days = document.getElementById("history-7-days");
const history30Days = document.getElementById("history-30-days");

const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const sortSelect = document.getElementById("sort-select");
const catalogueList = document.getElementById("catalogue-list");

const editArticleContainer = document.getElementById("edit-article-container");
const editArticleForm = document.getElementById("edit-article-form");
const editArticleTitle = document.getElementById("edit-article-title");
const editArticleDescription = document.getElementById(
  "edit-article-description",
);
const editArticlePrice = document.getElementById("edit-article-price");
const editArticleMessage = document.getElementById("edit-article-message");
const editArticleLoading = document.getElementById("edit-article-loading");
const cancelEditArticle = document.getElementById("cancel-edit-article");

const catalogueSuccess = document.getElementById("catalogue-success");

const addArticleButton = document.getElementById("add-article-button");
const articleFormContainer = document.getElementById("article-form-container");
const cancelArticle = document.getElementById("cancel-article");

const articleForm = document.getElementById("article-form");
const articleTitle = document.getElementById("article-title");
const articleDescription = document.getElementById("article-description");
const articlePrice = document.getElementById("article-price");

const articleSubmit = document.getElementById("article-submit");
const articleLoading = document.getElementById("article-loading");
const articleMessage = document.getElementById("article-message");

const catalogueSuccess = document.getElementById("catalogue-success");

let historyPeriod = "week";
let editingArticle = null;

async function loadMetalsHistory(spotData) {
  const [goldData, silverData] = await Promise.all([
    goldHistory(),
    silverHistory(),
  ]);

  state.history.gold.currentPrice = Number(toGram(spotData.xau.price));

  state.history.gold.previousPrice = Number(
    toGram(goldData.points[goldData.points.length - 1].c),
  );

  state.history.silver.currentPrice = Number(toGram(spotData.silver_usd_oz));

  state.history.silver.previousPrice = Number(
    toGram(silverData.points[silverData.points.length - 1].c),
  );

  state.history.gold.priceChange =
    state.history.gold.currentPrice - state.history.gold.previousPrice;

  state.history.silver.priceChange =
    state.history.silver.currentPrice - state.history.silver.previousPrice;

  state.history.gold.percentageChange =
    (state.history.gold.priceChange / state.history.gold.previousPrice) * 100;

  state.history.silver.percentageChange =
    (state.history.silver.priceChange / state.history.silver.previousPrice) *
    100;

  state.history.gold.weekPrices = goldWeekPrices(goldData);
  state.history.gold.monthPrices = goldMonthPrices(goldData);

  state.history.silver.weekPrices = silverWeekPrices(silverData);
  state.history.silver.monthPrices = silverMonthPrices(silverData);
}

async function loadPrices() {
  state.loading = true;
  state.error = null;

  render();

  try {
    const [data, exchangeData] = await Promise.all([
      fetchCurrentPrices(),
      fetchExchangeRates(),
    ]);

    state.prices = data;
    state.exchangeRates = exchangeData.rates;
    state.lastUpdate = data.updated_at;

    await loadMetalsHistory(data);

    state.loading = false;
    render();
    updateHistoryChart();
  } catch (error) {
    state.error = error.message;
    state.loading = false;
    render();

    console.error(error);
  }
}

function init() {
  const refreshButton = document.getElementById("refresh-button");
  const retryButton = document.getElementById("retry-button");

  state.currency = loadCurrency();

  currencySelect.value = state.currency;

  refreshButton.addEventListener("click", () => {
    location.reload();
  });

  retryButton.addEventListener("click", loadPrices);

  currencySelect.addEventListener("change", () => {
    state.currency = currencySelect.value;
    saveCurrency(state.currency);

    render();
    updateHistoryChart();

    if (state.estimation !== null) {
      calculateEstimation();
    }
  });

  loadPrices();

  history7Days.addEventListener("click", () => {
    historyPeriod = "week";
    updateHistoryChart();
  });

  history30Days.addEventListener("click", () => {
    historyPeriod = "month";
    updateHistoryChart();
  });

  historyMetal.addEventListener("change", updateHistoryChart);
}

function calculateEstimation() {
  const weight = state.estimation.weight;
  const metal = state.estimation.metal;

  if (metal === "gold") {
    renderMetalEstimation(weight, state.prices.xau.price);
  } else {
    renderMetalEstimation(weight, state.prices.silver_usd_oz);
  }
}

init();

estimatorForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const weightInput = document.getElementById("weight-input");
  const metalSelect = document.getElementById("estimator-metal");
  const weightError = document.getElementById("weight-error");

  const weight = Number(weightInput.value);
  const metal = metalSelect.value;

  weightError.textContent = "";

  if (weightInput.value === "" || weight <= 0) {
    weightError.textContent = "Veuillez entrer un poids valide.";
    return;
  }

  if (!state.prices) {
    weightError.textContent = "Les cours ne sont pas encore disponibles.";
    return;
  }

  if (
    state.currency !== "USD" &&
    state.exchangeRates[state.currency] === undefined
  ) {
    weightError.textContent = "Le taux de change est indisponible.";
    return;
  }

  state.estimation = {
    weight: weight,
    metal: metal,
  };

  calculateEstimation();
});

function updateHistoryChart() {
  let prices = [];

  if (historyMetal.value === "gold") {
    if (historyPeriod === "week") {
      prices = state.history.gold.weekPrices;
    } else {
      prices = state.history.gold.monthPrices;
    }
  } else {
    if (historyPeriod === "week") {
      prices = state.history.silver.weekPrices;
    } else {
      prices = state.history.silver.monthPrices;
    }
  }

  if (prices.length > 0) {
    renderChart(prices);
  }
}

async function loadArticles() {
  try {
    console.log("Loading articles...");

    const articles = await getArticles();

    console.log("Articles received:", articles);

    catalogue.articles = articles;

    updateCatalogue();
  } catch (error) {
    console.error("Catalogue error:", error);
    catalogue.error = error.message;
    renderCatalogue([]);
  }
}

function updateCatalogue() {
  if (!catalogue.articles) {
    return;
  }

  let filteredArticles = [...catalogue.articles];

  const searchValue = searchInput.value.toLowerCase();

  filteredArticles = filteredArticles.filter((article) =>
    article.title.toLowerCase().includes(searchValue),
  );

  const statusValue = statusFilter.value;

  if (statusValue !== "all") {
    filteredArticles = filteredArticles.filter(
      (article) => article.status === statusValue,
    );
  }

  const sortValue = sortSelect.value;

  if (sortValue === "title") {
    filteredArticles.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortValue === "price") {
    filteredArticles.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (sortValue === "date") {
    filteredArticles.sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  renderCatalogue(filteredArticles);
}

function updateLocalArticle(updatedArticle) {
  for (let i = 0; i < catalogue.articles.length; i++) {
    if (String(catalogue.articles[i].id) === String(updatedArticle.id)) {
      catalogue.articles[i] = updatedArticle;
    }
  }

  updateCatalogue();
}

function showCatalogueMessage(message, isError) {
  catalogueSuccess.textContent = message;
  catalogueSuccess.classList.remove("hidden");

  if (isError) {
    catalogueSuccess.className = "text-error bg-red-50 rounded-lg p-4 mt-5";
  } else {
    catalogueSuccess.className =
      "text-green-700 bg-green-50 rounded-lg p-4 mt-5";
  }
}

searchInput.addEventListener("input", updateCatalogue);
statusFilter.addEventListener("change", updateCatalogue);
sortSelect.addEventListener("change", updateCatalogue);

catalogueList.addEventListener("click", async (e) => {
  const editButton = e.target.closest(".edit-button");

  if (editButton) {
    const id = editButton.dataset.id;

    try {
      const article = await getArticle(id);

      editingArticle = article;

      editArticleTitle.value = article.title;
      editArticleDescription.value = article.description;
      editArticlePrice.value = article.price;

      editArticleMessage.textContent = "";

      document.getElementById("article-form-container").classList.add("hidden");

      editArticleContainer.classList.remove("hidden");
    } catch (error) {
      showCatalogueMessage(error.message, true);
      console.error(error);
    }

    return;
  }

  const priceButton = e.target.closest(".update-price-button");

  if (priceButton) {
    const id = priceButton.dataset.id;
    const priceInput = priceButton.parentElement.querySelector(".patch-price");

    if (!priceInput.reportValidity()) {
      return;
    }

    const price = Number(priceInput.value);

    if (price <= 0) {
      showCatalogueMessage("Veuillez entrer un prix valide.", true);
      return;
    }

    try {
      const updatedArticle = await updateArticlePartially(id, {
        price: price,
      });

      updateLocalArticle(updatedArticle);
      showCatalogueMessage("Prix modifié avec succès.", false);
    } catch (error) {
      showCatalogueMessage(error.message, true);
      console.error(error);
    }

    return;
  }

  const detailButton = e.target.closest(".detail-button");

  if (!detailButton) {
    return;
  }

  const id = detailButton.dataset.id;

  const oldDetails = document.getElementById("article-details");

  if (oldDetails) {
    oldDetails.remove();
  }

  try {
    const article = await getArticle(id);

    const details = document.createElement("div");
    const title = document.createElement("h3");
    const description = document.createElement("p");
    const price = document.createElement("p");
    const status = document.createElement("p");
    const date = document.createElement("p");

    title.textContent = article.title;
    description.textContent = article.description;
    price.textContent = `Prix : ${article.price} MAD`;
    status.textContent = `Statut : ${article.status}`;
    date.textContent = `Date : ${article.date}`;

    details.id = "article-details";

    details.className = "bg-white border border-soft-beige rounded-lg p-5 mt-4";

    title.className = "text-xl font-bold mb-3";

    details.append(title, description, price, status, date);

    catalogueList.appendChild(details);
  } catch (error) {
    const message = document.createElement("p");

    message.textContent = error.message;
    message.className = "text-error p-4";

    catalogueList.appendChild(message);

    console.error(error);
  }
});

catalogueList.addEventListener("change", async (e) => {
  const statusSelect = e.target.closest(".patch-status");

  if (!statusSelect) {
    return;
  }

  const id = statusSelect.dataset.id;
  let previousStatus = "";

  for (let i = 0; i < catalogue.articles.length; i++) {
    if (String(catalogue.articles[i].id) === String(id)) {
      previousStatus = catalogue.articles[i].status;
    }
  }

  try {
    const updatedArticle = await updateArticlePartially(id, {
      status: statusSelect.value,
    });

    updateLocalArticle(updatedArticle);
    showCatalogueMessage("Statut modifié avec succès.", false);
  } catch (error) {
    statusSelect.value = previousStatus;
    showCatalogueMessage(error.message, true);
    console.error(error);
  }
});

editArticleForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  editArticleMessage.textContent = "";

  const title = editArticleTitle.value.trim();
  const description = editArticleDescription.value.trim();
  const price = Number(editArticlePrice.value);

  if (title.length < 3 || title.length > 80) {
    editArticleMessage.textContent =
      "Le titre doit contenir entre 3 et 80 caractères.";
    return;
  }

  if (description.length < 10) {
    editArticleMessage.textContent =
      "La description doit contenir au moins 10 caractères.";
    return;
  }

  if (editArticlePrice.value === "" || price <= 0) {
    editArticleMessage.textContent = "Veuillez entrer un prix valide.";
    return;
  }

  if (!editingArticle) {
    editArticleMessage.textContent = "Aucun article sélectionné.";
    return;
  }

  const article = {
    ...editingArticle,
    title: title,
    description: description,
    price: price,
  };

  editArticleLoading.classList.remove("hidden");

  try {
    const updatedArticle = await updateArticle(editingArticle.id, article);

    updateLocalArticle(updatedArticle);

    editArticleContainer.classList.add("hidden");
    editArticleForm.reset();
    editingArticle = null;

    showCatalogueMessage("Article modifié avec succès.", false);
  } catch (error) {
    editArticleMessage.textContent = error.message;
    console.error(error);
  } finally {
    editArticleLoading.classList.add("hidden");
  }
});

cancelEditArticle.addEventListener("click", () => {
  editArticleContainer.classList.add("hidden");
  editArticleForm.reset();
  editArticleMessage.textContent = "";
  editingArticle = null;
});

// const addArticleButton = document.getElementById("add-article-button");
// const articleFormContainer = document.getElementById("article-form-container");
// const cancelArticleButton = document.getElementById("cancel-article");
// const articleForm = document.getElementById("article-form");
// addArticleButton.addEventListener("click", () => {
//   articleFormContainer.classList.remove("hidden");
//   editArticleContainer.classList.add("hidden");
// });

// cancelArticleButton.addEventListener("click", () => {
//   articleFormContainer.classList.add("hidden");
//   articleForm.reset();
// });

loadArticles();
