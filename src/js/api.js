const url = "https://xaus.com/api/v1/spot";
const silverUrl =
  "https://xaus.com/api/v1/chart?symbol=silver&range=5y&interval=1d";
const goldUrl = "https://xaus.com/api/v1/history";
const rates = "https://theratesapi.com/api/latest?base=USD&symbols=MAD,EUR";
const dbUrl = "http://localhost:3000";

export async function fetchCurrentPrices() {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch prices");
  }

  const data = await response.json();

  return data;
}

export async function goldHistory() {
  const response = await fetch(goldUrl);


  if (!response.ok) {
    throw new Error("Failed to fetch the gold history");
  }


  const data = await response.json();


  return data;
}

export async function silverHistory() {
  const response = await fetch(silverUrl);


  if (!response.ok) {
    throw new Error("Failed to fetch the silver history");
  }


  const data = await response.json();


  return data;
}

export async function fetchExchangeRates() {
  const response = await fetch(rates);

  if (!response.ok) {
    throw new Error("Failed to fetch rates");
  }

  const data = await response.json();

  return data;
}

export async function getArticles() {
  const response = await fetch(`${dbUrl}/articles`);

  if (!response.ok) {
    throw new Error("The articles aren't available");
  }

  const data = await response.json();

  return data;
}

export async function getArticle(id) {
  const response = await fetch(`${dbUrl}/articles/${id}`);

  if (!response.ok) {
    throw new Error("This article isn't available");
  }

  const data = await response.json();

  return data;
}

export async function createArticle(article) {
  const response = await fetch(`${dbUrl}/articles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(article),
  });

  if (!response.ok) {
    throw new Error("Impossible d'ajouter l'article.");
  }

  return await response.json();
}

export async function updateArticle(id, article) {
  const response = await fetch(`${dbUrl}/articles/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(article),
  });

  if (!response.ok) {
    throw new Error("Impossible de modifier l'article.");
  }

  return await response.json();
}

export async function updateArticlePartially(id, changes) {
  const response = await fetch(`${dbUrl}/articles/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(changes),
  });

  if (!response.ok) {
    throw new Error("Impossible de modifier l'article.");
  }

  return await response.json();
}
