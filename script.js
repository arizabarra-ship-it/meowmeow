const barraPhotos = [
  "photo-1.jpeg", "photo-2.jpeg", "photo-3.jpeg", "photo-4.jpeg",
  "photo-5.jpeg", "photo-6.jpeg", "photo-7.jpeg", "photo-8.jpeg",
  "photo-9.jpeg", "photo-10.jpeg", "photo-11.jpeg", "photo-12.jpeg",
  "photo-13.jpeg", "photo-14.jpeg", "photo-15.jpeg", "photo-16.jpeg",
  "photo-17.jpeg", "photo-18.jpeg", "photo-19.jpeg", "photo-20.jpeg",
  "photo-21.jpeg", "photo-22.jpeg", "photo-23.jpeg", "photo-24.jpeg",
  "photo-25.jpeg", "photo-26.jpeg", "photo-27.jpeg", "photo-28.jpeg",
  "photo-29.jpeg", "photo-30.jpeg", "photo-31.jpeg", "photo-32.jpeg",
  "photo-33.jpeg", "photo-34.jpeg"
];

const ayopPhotos = [
  "ayop-photo-1.jpeg", "ayop-photo-2.jpeg", "ayop-photo-3.jpeg",
  "ayop-photo-4.jpeg", "ayop-photo-5.jpeg", "ayop-photo-6.jpeg",
  "ayop-photo-7.jpeg"
];

const santosPhotos = [
  "santos-photo-1.png", "santos-photo-2.png", "santos-photo-3.png",
  "santos-photo-4.png", "santos-photo-5.png", "santos-photo-6.png",
  "santos-photo-7.png", "santos-photo-8.png", "santos-photo-9.png",
  "santos-photo-10.png",
  "krace-photo-1.png", "krace-photo-2.png", "krace-photo-3.png",
  "krace-photo-4.png", "krace-photo-5.png", "krace-photo-6.png",
  "santos-photo-17.png", "santos-photo-18.png", "santos-photo-19.png",
  "santos-photo-20.png"
];

const galleries = {
  barra: { photos: barraPhotos, element: document.getElementById("galleryGrid") },
  ayop: { photos: ayopPhotos, element: document.getElementById("ayopGalleryGrid") },
  santos: { photos: santosPhotos, element: document.getElementById("santosGalleryGrid") }
};

const photoDetails = new Map();

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function createPhotoDetails(index) {
  const firstDate = Date.UTC(2018, 0, 1);
  const lastDate = Date.UTC(2025, 11, 31);
  const timestamp = firstDate + Math.random() * (lastDate - firstDate);

  return {
    title: String(index + 1),
    date: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }).format(new Date(timestamp)),
  };
}

Object.values(galleries).forEach(({ photos }) => {
  photos.forEach((photo, index) => photoDetails.set(photo, createPhotoDetails(index)));
});

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxImageFrame = document.getElementById("lightboxImageFrame");
const drawingCanvas = document.getElementById("drawingCanvas");
const drawingContext = drawingCanvas.getContext("2d");
const drawingColor = document.getElementById("drawingColor");
const drawingSize = document.getElementById("drawingSize");
const photoDrawings = new Map();
let currentIndex = 0;
let activePhotos = barraPhotos;
let drawingMode = "pen";
let activeStroke = null;
let activePointerId = null;

function getCurrentPhotoStrokes() {
  const photo = activePhotos[currentIndex];
  if (!photoDrawings.has(photo)) photoDrawings.set(photo, []);
  return photoDrawings.get(photo);
}

function redrawPhoto() {
  const width = drawingCanvas.clientWidth;
  const height = drawingCanvas.clientHeight;
  if (!width || !height) return;

  const pixelRatio = window.devicePixelRatio || 1;
  const pixelWidth = Math.max(1, Math.round(width * pixelRatio));
  const pixelHeight = Math.max(1, Math.round(height * pixelRatio));
  if (drawingCanvas.width !== pixelWidth || drawingCanvas.height !== pixelHeight) {
    drawingCanvas.width = pixelWidth;
    drawingCanvas.height = pixelHeight;
  }

  drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawingContext.clearRect(0, 0, width, height);

  const photo = activePhotos[currentIndex];
  const strokes = photoDrawings.get(photo) || [];
  strokes.forEach((stroke) => {
    drawingContext.globalCompositeOperation = stroke.mode === "eraser" ? "destination-out" : "source-over";
    drawingContext.strokeStyle = stroke.color;
    drawingContext.fillStyle = stroke.color;
    drawingContext.lineWidth = Math.max(1, stroke.size * width);
    drawingContext.lineCap = "round";
    drawingContext.lineJoin = "round";

    if (stroke.points.length === 1) {
      const point = stroke.points[0];
      drawingContext.beginPath();
      drawingContext.arc(point.x * width, point.y * height, drawingContext.lineWidth / 2, 0, Math.PI * 2);
      drawingContext.fill();
      return;
    }

    drawingContext.beginPath();
    drawingContext.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
    stroke.points.slice(1).forEach((point) => {
      drawingContext.lineTo(point.x * width, point.y * height);
    });
    drawingContext.stroke();
  });
  drawingContext.globalCompositeOperation = "source-over";
}

function resizeDrawingCanvas() {
  requestAnimationFrame(redrawPhoto);
}

function updateLightboxPhoto() {
  const photo = activePhotos[currentIndex];
  const details = photoDetails.get(photo);
  lightboxImage.src = `assets/${photo}`;
  lightboxImage.alt = `Photo ${details.title}`;
  document.getElementById("lightboxTitle").textContent = details.title;
  document.getElementById("lightboxDate").textContent = details.date;
  resizeDrawingCanvas();
}

lightboxImage.addEventListener("load", resizeDrawingCanvas);

drawingCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !lightbox.classList.contains("open")) return;
  const bounds = drawingCanvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  event.preventDefault();
  activeStroke = {
    mode: drawingMode,
    color: drawingColor.value,
    size: Number(drawingSize.value) / bounds.width,
    points: [{
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
    }]
  };
  activePointerId = event.pointerId;
  getCurrentPhotoStrokes().push(activeStroke);
  drawingCanvas.setPointerCapture(event.pointerId);
  redrawPhoto();
});

drawingCanvas.addEventListener("pointermove", (event) => {
  if (!activeStroke || event.pointerId !== activePointerId) return;
  const bounds = drawingCanvas.getBoundingClientRect();
  activeStroke.points.push({
    x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
    y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
  });
  redrawPhoto();
});

function finishDrawing(event) {
  if (!activeStroke || event.pointerId !== activePointerId) return;
  activeStroke = null;
  activePointerId = null;
}

drawingCanvas.addEventListener("pointerup", finishDrawing);
drawingCanvas.addEventListener("pointercancel", finishDrawing);
window.addEventListener("resize", resizeDrawingCanvas);

const penTool = document.getElementById("penTool");
const eraserTool = document.getElementById("eraserTool");
function setDrawingMode(mode) {
  drawingMode = mode;
  penTool.classList.toggle("active", mode === "pen");
  eraserTool.classList.toggle("active", mode === "eraser");
  penTool.setAttribute("aria-pressed", String(mode === "pen"));
  eraserTool.setAttribute("aria-pressed", String(mode === "eraser"));
  drawingCanvas.style.cursor = mode === "eraser" ? "cell" : "crosshair";
}

penTool.addEventListener("click", () => setDrawingMode("pen"));
eraserTool.addEventListener("click", () => setDrawingMode("eraser"));
document.getElementById("drawingSize").addEventListener("input", (event) => {
  document.getElementById("drawingSizeValue").textContent = event.currentTarget.value;
});
document.getElementById("undoDrawing").addEventListener("click", () => {
  getCurrentPhotoStrokes().pop();
  redrawPhoto();
});
document.getElementById("clearDrawing").addEventListener("click", () => {
  photoDrawings.set(activePhotos[currentIndex], []);
  redrawPhoto();
});

function renderGallery(galleryName, filter = "") {
  const { photos, element: gallery } = galleries[galleryName];
  const query = filter.trim().toLowerCase();
  const visible = photos
    .map((file, index) => ({ file, index, title: `Portrait ${String(index + 1).padStart(2, "0")}` }))
    .filter((photo) => photo.title.toLowerCase().includes(query));

  if (!visible.length) {
    gallery.innerHTML = '<div class="empty-state">NO PORTRAITS FOUND</div>';
    return;
  }

  gallery.innerHTML = visible.map((photo) => `
    <article class="gallery-card" tabindex="0" role="button"
      aria-label="Open ${photo.title}" data-index="${photo.index}">
      <img src="assets/${photo.file}" alt="Gallery image ${photo.index + 1}" loading="lazy">
    </article>
  `).join("");

  gallery.querySelectorAll(".gallery-card").forEach((card) => {
    card.addEventListener("mouseenter", () => card.classList.add("zoomed"));
    card.addEventListener("mouseleave", () => {
      card.classList.remove("zoomed");
    });
    card.addEventListener("click", () => openLightbox(Number(card.dataset.index), photos));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(Number(card.dataset.index), photos);
      }
    });
  });
}

function openLightbox(index, photoSet = activePhotos) {
  activePhotos = photoSet;
  currentIndex = (index + activePhotos.length) % activePhotos.length;
  lightboxImageFrame.classList.remove("slide-from-left", "slide-from-right");
  updateLightboxPhoto();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
  document.getElementById("lightboxClose").focus();
}

function navigateLightbox(direction) {
  currentIndex = (currentIndex + direction + activePhotos.length) % activePhotos.length;
  lightboxImageFrame.classList.remove("slide-from-left", "slide-from-right");
  void lightboxImageFrame.offsetWidth;
  updateLightboxPhoto();
  lightboxImageFrame.classList.add(direction > 0 ? "slide-from-right" : "slide-from-left");
}

function closeLightbox() {
  activeStroke = null;
  activePointerId = null;
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
document.getElementById("prevImage").addEventListener("click", () => navigateLightbox(-1));
document.getElementById("nextImage").addEventListener("click", () => navigateLightbox(1));
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (!lightbox.classList.contains("open")) return;
  if (event.key === "Escape") closeLightbox();
  if (event.target instanceof HTMLElement && event.target.closest(".drawing-toolkit")) return;
  if (event.key === "ArrowLeft") navigateLightbox(-1);
  if (event.key === "ArrowRight") navigateLightbox(1);
});

const menuToggle = document.getElementById("menuToggle");
const menuPanel = document.getElementById("menuPanel");
menuToggle.addEventListener("click", () => {
  const open = menuPanel.classList.toggle("open");
  menuToggle.classList.toggle("active", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuPanel.setAttribute("aria-hidden", String(!open));
});
menuPanel.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  menuPanel.classList.remove("open");
  menuToggle.classList.remove("active");
  menuToggle.setAttribute("aria-expanded", "false");
  menuPanel.setAttribute("aria-hidden", "true");
}));

document.querySelectorAll(".wave-text").forEach((heading) => {
  const label = heading.textContent;
  heading.setAttribute("aria-label", label);
  heading.replaceChildren();
  let waveIndex = 0;

  label.split(/(\s+)/).forEach((word) => {
    if (!word) return;
    if (/^\s+$/.test(word)) {
      heading.appendChild(document.createTextNode(word));
      return;
    }

    const wordElement = document.createElement("span");
    wordElement.className = "wave-word";
    wordElement.setAttribute("aria-hidden", "true");
    for (const character of word) {
      const letter = document.createElement("span");
      letter.className = "wave-letter";
      letter.textContent = character;
      letter.style.setProperty("--wave-index", waveIndex);
      wordElement.appendChild(letter);
      waveIndex += 1;
    }
    heading.appendChild(wordElement);
  });
});

const categoryGrid = document.querySelector(".category-grid");
const categoryCards = Array.from(categoryGrid.querySelectorAll(".category-card"));
const galleryPointer = document.getElementById("galleryPointer");
let galleryPointerIndex = 0;
let galleryPointerDirection = 1;
let galleryPointerFollowing = false;
let galleryPointerTimer;

function moveGalleryPointerTo(index) {
  const card = categoryCards[index];
  galleryPointer.style.left = `${card.offsetLeft + card.offsetWidth / 2}px`;
  galleryPointer.style.top = `${card.offsetTop - 56}px`;
}

function patrolGalleryPointer() {
  if (galleryPointerFollowing) return;

  let nextIndex = galleryPointerIndex + galleryPointerDirection;
  if (nextIndex < 0 || nextIndex >= categoryCards.length) {
    galleryPointerDirection *= -1;
    nextIndex = galleryPointerIndex + galleryPointerDirection;
  }
  galleryPointerIndex = nextIndex;
  moveGalleryPointerTo(galleryPointerIndex);
  galleryPointerTimer = window.setTimeout(patrolGalleryPointer, 1500);
}

moveGalleryPointerTo(galleryPointerIndex);
galleryPointerTimer = window.setTimeout(patrolGalleryPointer, 1000);
window.addEventListener("resize", () => moveGalleryPointerTo(galleryPointerIndex));

categoryCards.forEach((card, index) => {
  card.addEventListener("mouseenter", () => {
    window.clearTimeout(galleryPointerTimer);
    galleryPointerFollowing = true;
    galleryPointerIndex = index;
    categoryGrid.classList.add("card-hovering");
    moveGalleryPointerTo(index);
  });
  card.addEventListener("mouseleave", (event) => {
    const nextCard = event.relatedTarget && typeof event.relatedTarget.closest === "function"
      ? event.relatedTarget.closest(".category-card")
      : null;
    if (!nextCard || !categoryGrid.contains(nextCard)) {
      categoryGrid.classList.remove("card-hovering");
      galleryPointerFollowing = false;
      galleryPointerTimer = window.setTimeout(patrolGalleryPointer, 700);
    }
  });
});

function setupGallerySearch(toggleId, wrapId, inputId, galleryName) {
  const toggle = document.getElementById(toggleId);
  const wrap = document.getElementById(wrapId);
  const input = document.getElementById(inputId);

  toggle.addEventListener("click", () => {
    const open = wrap.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    if (open) input.focus();
  });
  input.addEventListener("input", () => renderGallery(galleryName, input.value));
}

setupGallerySearch("searchToggle", "searchWrap", "searchInput", "barra");
setupGallerySearch("ayopSearchToggle", "ayopSearchWrap", "ayopSearchInput", "ayop");
setupGallerySearch("santosSearchToggle", "santosSearchWrap", "santosSearchInput", "santos");
renderGallery("barra");
renderGallery("ayop");
renderGallery("santos");
