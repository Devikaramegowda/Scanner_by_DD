// DOM elements
const imageInput = document.getElementById("imageInput");
const cameraInput = document.getElementById("cameraInput");
const preview = document.getElementById("preview");
const ocrButton = document.getElementById("ocrButton");
const clearButton = document.getElementById("clearButton");
const statusText = document.getElementById("statusText");
const progressBar = document.getElementById("progressBar");
const progressInner = document.getElementById("progressInner");

const outputText = document.getElementById("outputText");
const fontSelect = document.getElementById("fontSelect");
const copyButton = document.getElementById("copyButton");
const shareButton = document.getElementById("shareButton");
const pdfButton = document.getElementById("pdfButton");
const actionStatus = document.getElementById("actionStatus");

let selectedImageFile = null;

// Common handler for camera / gallery input
function handleImageSelection(file) {
  if (!file) {
    selectedImageFile = null;
    preview.style.display = "none";
    ocrButton.disabled = true;
    statusText.textContent = "No image selected.";
    return;
  }

  selectedImageFile = file;
  const url = URL.createObjectURL(file);
  preview.src = url;
  preview.style.display = "block";
  statusText.textContent = "Image selected. Click 'Extract Text' to run OCR.";
  ocrButton.disabled = false;
}

// Handle gallery selection
imageInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  handleImageSelection(file);
});

// Handle camera capture (mobile)
cameraInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  handleImageSelection(file);
});

// Run OCR using Tesseract.js
ocrButton.addEventListener("click", async () => {
  if (!selectedImageFile) {
    statusText.textContent = "Please select or capture an image first.";
    return;
  }

  ocrButton.disabled = true;
  clearButton.disabled = true;
  copyButton.disabled = true;
  shareButton.disabled = true;
  pdfButton.disabled = true;
  progressBar.style.display = "block";
  progressInner.style.width = "0%";
  statusText.textContent = "Loading OCR engine (first time may take a while)...";

  try {
    const { Tesseract } = window;
    const imageUrl = URL.createObjectURL(selectedImageFile);

    const result = await Tesseract.recognize(imageUrl, "eng+kan", {
      logger: (m) => {
        if (m.status === "recognizing text" && m.progress) {
          const pct = Math.round(m.progress * 100);
          progressInner.style.width = pct + "%";
          statusText.textContent = `Recognizing text... ${pct}%`;
        } else if (m.status) {
          statusText.textContent = m.status + "...";
        }
      },
    });

    const text = result.data.text || "";
    outputText.value = text.trim();
    statusText.textContent = "OCR completed ✅";

    if (outputText.value.length > 0) {
      copyButton.disabled = false;
      pdfButton.disabled = false;
      if (navigator.share) {
        shareButton.disabled = false;
      }
    } else {
      statusText.textContent = "No text detected. Try a clearer image.";
    }
  } catch (err) {
    console.error(err);
    statusText.textContent = "Error during OCR. Check console for details.";
  } finally {
    progressBar.style.display = "none";
    ocrButton.disabled = false;
    clearButton.disabled = false;
  }
});

// Clear all
clearButton.addEventListener("click", () => {
  imageInput.value = "";
  cameraInput.value = "";
  selectedImageFile = null;
  preview.src = "";
  preview.style.display = "none";

  outputText.value = "";
  ocrButton.disabled = true;
  copyButton.disabled = true;
  shareButton.disabled = true;
  pdfButton.disabled = true;

  statusText.textContent = "Cleared. No image selected.";
  actionStatus.textContent = "";
  progressBar.style.display = "none";
  progressInner.style.width = "0%";
});

// Change font of output text
fontSelect.addEventListener("change", () => {
  const value = fontSelect.value;
  if (value === "system") {
    outputText.style.fontFamily =
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  } else {
    outputText.style.fontFamily =
      `"${value}", "Noto Sans Kannada", "Baloo Tamma 2", system-ui`;
  }
});

// Copy text
copyButton.addEventListener("click", async () => {
  const text = outputText.value.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    actionStatus.textContent = "Text copied to clipboard ✅";
  } catch (err) {
    console.error(err);
    actionStatus.textContent = "Failed to copy text.";
  }
});

// Share text (Web Share API)
shareButton.addEventListener("click", async () => {
  const text = outputText.value.trim();
  if (!text || !navigator.share) return;
  try {
    await navigator.share({
      title: "Scanned OCR Text",
      text: text,
    });
    actionStatus.textContent = "Text shared successfully ✅";
  } catch (err) {
    console.error(err);
    actionStatus.textContent = "Share cancelled or failed.";
  }
});

// Download text as PDF using browser print dialog
pdfButton.addEventListener("click", () => {
  const text = outputText.value.trim();
  if (!text) return;

  // Open a new window/tab (works for desktop & most mobile browsers / WebViews)
  const win = window.open("", "_blank");

  // Escape HTML & keep line breaks
  const escapedText = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="kn">
    <head>
      <meta charset="UTF-8" />
      <title>Scanner by DD – OCR Text</title>
      <link
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600&display=swap"
        rel="stylesheet"
      />
      <style>
        body {
          font-family: "Noto Sans Kannada", "Noto Serif Kannada", system-ui, sans-serif;
          white-space: normal;
          line-height: 1.6;
          font-size: 16px;
          padding: 24px;
        }
      </style>
    </head>
    <body>${escapedText}</body>
    </html>
  `);

  win.document.close();

  // Give a small delay so fonts/content load before print
  win.focus();
  setTimeout(() => {
    win.print();
  }, 500);

  actionStatus.textContent = "Print dialog opened. Choose 'Save as PDF' ✅";
});
