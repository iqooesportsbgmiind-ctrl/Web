<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, interactive-widget=resizes-visual">
<title>Search Form</title>
<style>
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }

  body {
    background-color: #ffffff;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 16px;
  }

  .form-wrapper {
    flex-shrink: 0;
    overflow-anchor: none;
    width: 100%;
    max-width: 420px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .form-wrapper > * {
    flex-shrink: 0;
  }

  .input-box {
    position: relative;
    width: 100%;
    height: 60px;
    background-color: #ffffff;
    border: 1px solid #cbd2d9;
    border-radius: 16px;
    transition: border-color 0.15s ease;
  }

  .input-box:focus-within {
    border: 1.2px solid #1c1e21;
  }

  .input-box input {
    width: 100%;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    padding: 23px 52px 7px 16px;
    font-size: 16px;
    line-height: 20px;
    color: #1c1e21;
    border-radius: 16px;
    caret-color: #1c1e21;
  }

  #categoryInput.masked-text:not(:placeholder-shown) {
    -webkit-text-security: disc;
  }

  #categoryInput::placeholder {
    color: transparent;
  }

  @supports not (-webkit-text-security: disc) {
    #categoryInput.masked-text:not(:placeholder-shown) {
      color: transparent;
    }

    .form-wrapper [data-category-dots]::after {
      content: attr(data-category-dots);
      position: absolute;
      inset: 23px 52px 7px 16px;
      display: flex;
      align-items: center;
      overflow: hidden;
      pointer-events: none;
      font-size: 16px;
      color: #1c1e21;
    }
  }

  .input-box label {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 16px;
    line-height: 20px;
    color: #65676b;
    pointer-events: none;
    transition: top 0.15s ease, transform 0.15s ease, font-size 0.15s ease;
  }

  .input-box input:focus + label,
  .input-box input:not(:placeholder-shown) + label {
    top: 10px;
    transform: translateY(0);
    font-size: 12px;
    line-height: 16px;
    color: #65676b;
  }

  .input-icon {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #1c1e21;
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: 50%;
    transition: background-color 0.15s ease, opacity 0.15s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .input-icon:active {
    background-color: rgba(0, 0, 0, 0.1);
  }

  .input-icon svg {
    width: 22px;
    height: 22px;
  }

  #toggleEyeBtn {
    opacity: 0;
    pointer-events: none;
  }

  .input-box:focus-within #toggleEyeBtn {
    opacity: 1;
    pointer-events: auto;
  }

  .search-btn {
    width: 100%;
    height: 46px;
    background-color: #0064e0;
    color: #ffffff;
    border: none;
    border-radius: 9999px;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
    transition: background-color 0.15s ease, transform 0.1s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .search-btn:hover {
    background-color: #0055bf;
  }

  .search-btn:active {
    background-color: #004aa6;
    transform: scale(0.99);
  }
</style>
</head>
<body>

<form class="form-wrapper" onsubmit="return false;">
  <div class="input-box">
    <input type="text" id="moviesInput" placeholder=" " autocomplete="off">
    <label for="moviesInput">Movies Series and Episodes</label>
    <span class="input-icon" aria-label="Info">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="9.5"></circle>
        <line x1="12" y1="11" x2="12" y2="16.2"></line>
        <circle cx="12" cy="7.8" r="0.6" fill="currentColor" stroke="none"></circle>
      </svg>
    </span>
  </div>

  <div class="input-box">
    <input type="text" id="categoryInput" placeholder=" " autocomplete="off">
    <label for="categoryInput">Cetogery</label>
    <button type="button" class="input-icon" id="toggleEyeBtn" aria-label="Toggle visibility" aria-pressed="false">
      <svg id="eyeOffIcon" style="display: none;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path>
        <line x1="2.5" y1="2.5" x2="21.5" y2="21.5"></line>
      </svg>
      <svg id="eyeIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    </button>
  </div>

  <button type="submit" class="search-btn">Search</button>
</form>

<script>
  const categoryInput = document.getElementById('categoryInput');
  const toggleEyeBtn = document.getElementById('toggleEyeBtn');
  const eyeIcon = document.getElementById('eyeIcon');
  const eyeOffIcon = document.getElementById('eyeOffIcon');

  (function () {
    const nativeMask = CSS.supports("-webkit-text-security", "disc");

    function setMasked(requested) {
      const masked = requested && categoryInput.value.trim().length > 0;
      categoryInput.classList.toggle("masked-text", masked);
      toggleEyeBtn.setAttribute("aria-pressed", String(masked));
      eyeOffIcon.style.display = masked ? "block" : "none";
      eyeIcon.style.display = masked ? "none" : "block";

      if (!nativeMask) {
        const field = categoryInput.parentElement;
        if (masked) field.dataset.categoryDots = "•".repeat(Array.from(categoryInput.value).length);
        else delete field.dataset.categoryDots;
      }
    }

    categoryInput.addEventListener("input", () => {
      if (!categoryInput.classList.contains("masked-text")) return;
      if (!nativeMask || !categoryInput.value.trim()) setMasked(true);
    });
    toggleEyeBtn.addEventListener("mousedown", (event) => event.preventDefault());
    toggleEyeBtn.addEventListener("click", () => {
      setMasked(!categoryInput.classList.contains("masked-text"));
      categoryInput.focus({ preventScroll: true });
    });

    // Keep the form at its original offset in the layout while the keyboard is open.
    // offsetTop excludes scrolling and our own translation.
    const panel = categoryInput.closest(".form-wrapper");
    let anchor = null;
    let releaseTimer;

    function alignPanel() {
      if (window.innerWidth !== anchor.width) {
        anchor = { width: window.innerWidth, top: panel.offsetTop };
      }
      const shift = anchor.top - panel.offsetTop;
      panel.style.translate = shift ? "0 " + shift + "px" : "";
    }

    panel.addEventListener("focusin", () => {
      clearTimeout(releaseTimer);
      if (anchor) return;
      anchor = { width: window.innerWidth, top: panel.offsetTop };
      window.addEventListener("resize", alignPanel);
      window.visualViewport?.addEventListener("resize", alignPanel);
    });

    panel.addEventListener("focusout", () => {
      // Allow a field switch or keyboard dismissal to finish before releasing.
      releaseTimer = setTimeout(() => {
        window.removeEventListener("resize", alignPanel);
        window.visualViewport?.removeEventListener("resize", alignPanel);
        panel.style.translate = "";
        anchor = null;
      }, 350);
    });
  })();
</script>

</body>
</html>
