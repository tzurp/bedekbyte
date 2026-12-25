import { initializePaddle } from "@paddle/paddle-js";
import { lifetimeOffer, tiers } from "./tiers.js";

const environment = import.meta.env.VITE_PADDLE_ENVIRONMENT;
const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN;
const transactionStorageKey = "bedekbyte-paddle-transaction-id";

if (!["sandbox", "production"].includes(environment)) {
  throw new Error("VITE_PADDLE_ENVIRONMENT must be set to sandbox or production.");
}
if (!token) {
  throw new Error("VITE_PADDLE_CLIENT_TOKEN is required to load the pricing page.");
}
const expectedTokenPrefix = environment === "sandbox" ? "test_" : "live_";
if (!token.startsWith(expectedTokenPrefix)) {
  throw new Error(`The pricing page requires a Paddle ${environment} token beginning with ${expectedTokenPrefix}.`);
}

const statusElement = document.querySelector("#pricing-status");
const cardsElement = document.querySelector("#pricing-cards");
const lifetimeCardElement = document.querySelector("#lifetime-card");
const billingButtons = [...document.querySelectorAll("[data-billing]")];
const emailInput = document.querySelector("#checkout-email");
const emailConfirmationInput = document.querySelector("#checkout-email-confirmation");
const emailStatusElement = document.querySelector("#checkout-email-status");
let paddle;
let billingPeriod = "month";
let localizedTotals = new Map();
let pricingLoaded = false;

function formatError(error) {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error === "object") {
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
    if ("error" in error && typeof error.error === "string") {
      return error.error;
    }
    if (
      "error" in error &&
      error.error &&
      typeof error.error === "object" &&
      "message" in error.error &&
      typeof error.error.message === "string"
    ) {
      return error.error.message;
    }
  }
  return "An unexpected Paddle error occurred. Check the browser console for details.";
}

function setStatus(message, state = "info") {
  statusElement.textContent = message;
  statusElement.dataset.state = state;
}

function getConfirmedEmail() {
  const email = emailInput.value.trim();
  const confirmation = emailConfirmationInput.value.trim();

  if (!email || !confirmation) {
    emailStatusElement.textContent = "Enter and confirm your email before checkout.";
    emailStatusElement.dataset.state = "info";
    return null;
  }

  if (!emailInput.validity.valid || !emailConfirmationInput.validity.valid) {
    emailStatusElement.textContent = "Enter a valid email address in both fields.";
    emailStatusElement.dataset.state = "error";
    return null;
  }

  if (email.toLowerCase() !== confirmation.toLowerCase()) {
    emailStatusElement.textContent = "The email addresses do not match.";
    emailStatusElement.dataset.state = "error";
    return null;
  }

  emailStatusElement.textContent = "Email addresses match.";
  emailStatusElement.dataset.state = "success";
  return email;
}

function updateCheckoutAvailability() {
  const canCheckout = pricingLoaded && getConfirmedEmail() !== null;
  for (const button of document.querySelectorAll("[data-subscribe], [data-lifetime-checkout]")) {
    button.disabled = !canCheckout;
    const hint = document.getElementById(button.getAttribute("aria-describedby"));
    if (hint) {
      hint.hidden = canCheckout;
    }
  }
}

function createCheckoutHint() {
  const hint = document.createElement("p");
  hint.className = "pricing-checkout-hint";
  hint.setAttribute("role", "note");
  hint.textContent = "Enter and verify your email above to continue.";
  hint.hidden = false;
  return hint;
}

function createTierCard(tier) {
  const card = document.createElement("article");
  card.className = "pricing-card";

  const title = document.createElement("h2");
  title.textContent = tier.name;

  const description = document.createElement("p");
  description.className = "pricing-description";
  description.textContent = tier.description;

  const price = document.createElement("p");
  price.className = "pricing-amount";
  price.dataset.priceFor = tier.name;
  price.setAttribute("aria-label", `${tier.name} price`);
  price.textContent = "—";

  const cadence = document.createElement("p");
  cadence.className = "pricing-cadence";
  cadence.dataset.cadenceFor = tier.name;

  const featureList = document.createElement("ul");
  for (const feature of tier.features) {
    const item = document.createElement("li");
    item.textContent = feature;
    featureList.append(item);
  }

  const subscribeButton = document.createElement("button");
  subscribeButton.type = "button";
  subscribeButton.className = "button button-primary pricing-subscribe";
  subscribeButton.dataset.subscribe = tier.name;
  subscribeButton.disabled = true;
  subscribeButton.textContent = "Subscribe";
  subscribeButton.addEventListener("click", () => openCheckout(tier.priceId[billingPeriod]));

  const hint = createCheckoutHint();
  hint.id = `checkout-hint-${tier.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  subscribeButton.setAttribute("aria-describedby", hint.id);
  card.append(title, description, price, cadence, featureList, subscribeButton, hint);
  return card;
}

function renderCards() {
  cardsElement.replaceChildren(...tiers.map(createTierCard));
  lifetimeCardElement.replaceChildren(createLifetimeCard());
}

function createLifetimeCard() {
  const card = document.createElement("article");
  card.className = "pricing-card pricing-card-one-time";

  const title = document.createElement("h3");
  title.textContent = lifetimeOffer.name;

  const description = document.createElement("p");
  description.className = "pricing-description";
  description.textContent = lifetimeOffer.description;

  const price = document.createElement("p");
  price.className = "pricing-amount";
  price.dataset.lifetimePrice = "";
  price.setAttribute("aria-label", `${lifetimeOffer.name} price`);
  price.textContent = "—";

  const cadence = document.createElement("p");
  cadence.className = "pricing-cadence";
  cadence.textContent = "one-time payment";

  const featureList = document.createElement("ul");
  for (const feature of lifetimeOffer.features) {
    const item = document.createElement("li");
    item.classList.toggle("feature-not-included", feature === "Future updates not included");
    item.textContent = feature;
    featureList.append(item);
  }

  const checkoutButton = document.createElement("button");
  checkoutButton.type = "button";
  checkoutButton.className = "button button-primary pricing-subscribe";
  checkoutButton.dataset.lifetimeCheckout = "";
  checkoutButton.disabled = true;
  checkoutButton.textContent = "Get lifetime access";
  checkoutButton.addEventListener("click", () => openCheckout(lifetimeOffer.priceId));

  const hint = createCheckoutHint();
  hint.id = "checkout-hint-lifetime";
  checkoutButton.setAttribute("aria-describedby", hint.id);
  card.append(title, description, price, cadence, featureList, checkoutButton, hint);
  return card;
}

function updatePrices() {
  for (const tier of tiers) {
    const total = localizedTotals.get(tier.priceId[billingPeriod]);
    const priceElement = cardsElement.querySelector(`[data-price-for="${tier.name}"]`);
    const cadenceElement = cardsElement.querySelector(`[data-cadence-for="${tier.name}"]`);

    if (total) {
      priceElement.textContent = total;
      cadenceElement.textContent = `billed ${billingPeriod === "month" ? "monthly" : "yearly"}`;
    }

  }

  const lifetimeTotal = localizedTotals.get(lifetimeOffer.priceId);
  if (lifetimeTotal) {
    lifetimeCardElement.querySelector("[data-lifetime-price]").textContent = lifetimeTotal;
  }
}

function updateBillingPeriod(nextPeriod) {
  billingPeriod = nextPeriod;
  for (const button of billingButtons) {
    const isSelected = button.dataset.billing === billingPeriod;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  }
  updatePrices();
}

function openCheckout(priceId) {
  if (!paddle || !localizedTotals.has(priceId)) {
    setStatus("Checkout is unavailable until Paddle pricing has loaded.", "error");
    return;
  }

  const email = getConfirmedEmail();
  if (!email) {
    emailInput.focus();
    return;
  }

  try {
    paddle.Checkout.open({
      items: [{ priceId, quantity: 1 }],
      customer: { email },
      settings: {
        displayMode: "overlay",
        variant: "one-page",
        allowLogout: false,
        successUrl: new URL("/welcome/", window.location.origin).href,
      },
    });
  } catch (error) {
    console.error("Paddle Checkout could not be opened.", error);
    setStatus(`Checkout could not be opened: ${formatError(error)}`, "error");
  }
}

async function loadPricing() {
  renderCards();
  setStatus("Loading localized prices…");

  try {
    paddle = await initializePaddle({
      environment,
      token,
      eventCallback: (event) => {
        if (event.name !== "checkout.completed") {
          return;
        }

        const transactionId = event.data?.transaction_id;
        if (typeof transactionId !== "string" || transactionId.length === 0) {
          console.error("Paddle's completed checkout event did not include a transaction ID.", event);
          return;
        }

        try {
          window.sessionStorage.setItem(transactionStorageKey, transactionId);
        } catch (error) {
          console.error("The Paddle transaction ID could not be saved for the welcome page.", error);
        }
      },
    });
    if (!paddle) {
      throw new Error("Paddle.js did not initialize.");
    }

    const previews = await Promise.all([
      ...["month", "year"].map((period) =>
        paddle.PricePreview({
          items: tiers.map((tier) => ({
            priceId: tier.priceId[period],
            quantity: 1,
          })),
        }),
      ),
      paddle.PricePreview({
        items: [{ priceId: lifetimeOffer.priceId, quantity: 1 }],
      }),
    ]);
    const lineItems = previews.flatMap((preview) => preview?.data?.details?.lineItems ?? []);

    if (lineItems.length !== tiers.length * 2 + 1) {
      throw new Error("Paddle returned an incomplete price preview.");
    }

    localizedTotals = new Map(lineItems.map((item) => [item.price.id, item.formattedTotals?.total]));

    for (const tier of tiers) {
      for (const period of ["month", "year"]) {
        const total = localizedTotals.get(tier.priceId[period]);
        if (typeof total !== "string" || total.length === 0) {
          throw new Error(`Paddle did not return a formatted total for ${tier.name} (${period}).`);
        }
      }
    }
    const lifetimeTotal = localizedTotals.get(lifetimeOffer.priceId);
    if (typeof lifetimeTotal !== "string" || lifetimeTotal.length === 0) {
      throw new Error(`Paddle did not return a formatted total for ${lifetimeOffer.name}.`);
    }

    updatePrices();
    pricingLoaded = true;
    updateCheckoutAvailability();
    setStatus("Prices are localized automatically for your location.");
  } catch (error) {
    console.error("Paddle pricing could not be loaded.", error);
    setStatus(`Prices could not be loaded: ${formatError(error)}`, "error");
  }
}

for (const button of billingButtons) {
  button.addEventListener("click", () => updateBillingPeriod(button.dataset.billing));
}

emailInput.addEventListener("input", updateCheckoutAvailability);
emailConfirmationInput.addEventListener("input", updateCheckoutAvailability);

const copyrightYear = document.querySelector("#copyright-year");
copyrightYear.textContent = String(new Date().getFullYear());

loadPricing();
