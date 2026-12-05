const transactionStorageKey = "bedekbyte-paddle-transaction-id";
const transactionPanel = document.querySelector("#transaction-panel");
const transactionElement = document.querySelector("#transaction-id");
const unavailableMessage = document.querySelector("#transaction-unavailable");
const copyButton = document.querySelector("#copy-transaction-id");
const copyStatus = document.querySelector("#copy-status");

let transactionId;
try {
  transactionId = window.sessionStorage.getItem(transactionStorageKey);
} catch (error) {
  console.error("The Paddle transaction ID could not be read from this browser session.", error);
}

if (transactionId) {
  transactionElement.textContent = transactionId;
  transactionPanel.hidden = false;

  copyButton.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.");
      }

      await navigator.clipboard.writeText(transactionId);
      copyStatus.textContent = "Transaction ID copied.";
    } catch (error) {
      console.error("The Paddle transaction ID could not be copied.", error);
      copyStatus.textContent = "Copy failed. Select the transaction ID above and copy it.";
    }
  });
} else {
  unavailableMessage.textContent =
    "No transaction ID is available in this browser session. If you just completed checkout, return to this page in the same tab or check your Paddle receipt.";
  unavailableMessage.hidden = false;
}
