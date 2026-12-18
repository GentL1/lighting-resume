"use strict";

const albums = {
  eric: {
    title: "巫啟賢 2026 世界巡迴演唱會 臺北站",
    photos: [
      [4, "金色光束與舞台中央的白色追光"],
      [2, "冷白色光束由舞台兩側向外散開"],
      [3, "紅色光束交錯的演唱會全景"],
    ],
  },
  shopee: {
    title: "2026 蝦皮尾牙",
    photos: [
      [2, "青綠色舞台燈光與交錯光束下的樂團演出"],
      [1, "藍色舞台燈光下，歌手與樂手面向觀眾演出"],
      [3, "暖橘色光束勾勒舞台與觀眾席"],
    ],
  },
  ntnu: {
    title: "師大 115 級體育表演會《High Five 就現在》",
    photos: [
      [2, "藍綠色燈光下，兩組舞者在舞台上交鋒"],
      [1, "淡紫光下，舞者以兩列隊形伸展"],
      [3, "紅色燈光下，橘衣舞者完成群舞隊形"],
      [4, "藍色側光與白光照亮器械表演"],
    ],
  },
  depence: {
    title: "個人燈光模擬",
    photos: [
      [3, "黃色光束沿延伸舞台交錯的模擬畫面"],
      [1, "紅色舞台與白色燈光的正面模擬"],
      [2, "金色燈光與交叉光束的正面模擬"],
    ],
  },
};

// The single-file export supplies the additional gallery images inline.
const embeddedPhotos = {};

const galleryText = (text) => window.portfolioLanguage?.translate(text) ?? text;
let activeAlbum;
const gallery = document.querySelector("#gallery");
const title = gallery.querySelector("#gallery-title");
let photo = gallery.querySelector(".gallery-photo");
const photoFrame = document.createElement("div");
photoFrame.className = "gallery-photo-frame";
photo.before(photoFrame);
photoFrame.append(photo);
const count = gallery.querySelector(".gallery-count");
const thumbnails = gallery.querySelector(".gallery-thumbs");
let activePhotos = [];
let current = 0;
let requested = 0;
let requestId = 0;
let fadingPhoto;
const galleryMotion = matchMedia("(prefers-reduced-motion: reduce)");

function removeFadingPhoto() {
  fadingPhoto?.remove();
  fadingPhoto = undefined;
}

function markCurrent(index) {
  current = index;
  count.textContent = String(current + 1) + " / " + activePhotos.length;

  for (const [position, thumbnail] of Array.from(thumbnails.children).entries()) {
    thumbnail.setAttribute("aria-pressed", String(position === current));
  }
}

async function showPhoto(index) {
  const next = (index + activePhotos.length) % activePhotos.length;
  const { path, description } = activePhotos[next];
  const request = ++requestId;
  requested = next;

  if (!gallery.open) {
    removeFadingPhoto();
    photo.src = path;
    photo.alt = galleryText(description);
    markCurrent(next);
    return;
  }
  if (next === current) return;

  const incoming = new Image();
  incoming.className = "gallery-photo";
  incoming.src = path;
  try {
    await incoming.decode();
  } catch {
    if (request === requestId) requested = current;
    return;
  }
  if (!gallery.open || request !== requestId) return;

  removeFadingPhoto();
  const outgoing = photo;
  incoming.alt = galleryText(description);
  outgoing.replaceWith(incoming);
  photo = incoming;
  markCurrent(next);

  if (galleryMotion.matches || typeof outgoing.animate !== "function") return;
  outgoing.classList.add("gallery-photo-outgoing");
  outgoing.setAttribute("aria-hidden", "true");
  photoFrame.append(outgoing);
  fadingPhoto = outgoing;
  const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 300,
    easing: "ease-in-out",
  });
  fade.onfinish = () => {
    if (fadingPhoto === outgoing) removeFadingPhoto();
  };
}

gallery.addEventListener("close", () => {
  requestId += 1;
  removeFadingPhoto();
});
galleryMotion.addEventListener("change", () => {
  if (galleryMotion.matches) removeFadingPhoto();
});

function albumPhotos(link) {
  const id = link.dataset.gallery;
  return albums[id].photos.map(([number, description], index) => {
    const file = `${id}-${String(number).padStart(2, "0")}.webp`;
    const path = index === 0 ? link.getAttribute("href") : embeddedPhotos[file] ?? `assets/images/${file}`;
    return { path, description };
  });
}

for (const link of document.querySelectorAll("[data-gallery]")) {
  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
        event.altKey || typeof gallery.showModal !== "function") return;

    event.preventDefault();
    activeAlbum = link.dataset.gallery;
    title.textContent = galleryText(albums[activeAlbum].title);
    activePhotos = albumPhotos(link);

    const buttons = activePhotos.map(({ path, description }, position) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-thumb";
      button.setAttribute("aria-label", thumbnailLabel(position, description));

      const image = document.createElement("img");
      image.src = path;
      image.alt = "";
      button.append(image);
      button.addEventListener("click", () => showPhoto(position));
      return button;
    });

    thumbnails.replaceChildren(...buttons);
    showPhoto(Number(link.dataset.galleryIndex ?? 0));
    link.focus({ preventScroll: true });
    gallery.showModal();
  });
}

function thumbnailLabel(position, description) {
  return window.portfolioLanguage?.isKorean
    ? `${position + 1}번째 사진: ${galleryText(description)}`
    : `第 ${position + 1} 張，${description}`;
}

document.addEventListener("portfolio-language-change", () => {
  if (!gallery.open) return;
  title.textContent = galleryText(albums[activeAlbum].title);
  photo.alt = galleryText(activePhotos[current].description);
  for (const [index, thumb] of [...thumbnails.children].entries()) {
    thumb.setAttribute("aria-label", thumbnailLabel(index, activePhotos[index].description));
  }
});

gallery.querySelector(".gallery-prev").addEventListener("click", () => showPhoto(requested - 1));
gallery.querySelector(".gallery-next").addEventListener("click", () => showPhoto(requested + 1));

gallery.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    showPhoto(requested + (event.key === "ArrowLeft" ? -1 : 1));
  }
});

gallery.addEventListener("click", (event) => {
  if (event.target === gallery) gallery.close();
});


(() => {
  const intervalMs = 3000;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  for (const rotation of document.querySelectorAll("[data-photo-rotation]")) {
    const link = rotation.querySelector("[data-gallery]");
    const image = rotation.querySelector("img");
    const button = rotation.querySelector(".photo-rotation-toggle");
    const photos = link ? albumPhotos(link) : [
      { path: image.getAttribute("src"), description: image.alt },
      { path: image.dataset.nextSrc, description: image.dataset.nextAlt },
    ];
    let current = 0;
    let currentDescription = image.alt;
    let showing = false;
    let paused = reducedMotion.matches;
    let timer;
    let preloaded;
    let outgoing;

    function removeOutgoing() {
      outgoing?.remove();
      outgoing = undefined;
    }

    async function advance() {
      if (gallery.open) return;
      const previous = current;
      for (let step = 1; step < photos.length; step += 1) {
        const next = (previous + step) % photos.length;
        const incoming = preloaded[next];
        if (!incoming.complete || !incoming.naturalWidth) continue;
        try {
          await incoming.decode();
        } catch {
          continue;
        }
        if (current !== previous || !showing || paused || document.hidden || gallery.open) return;

        removeOutgoing();
        if (!reducedMotion.matches && typeof image.animate === "function") {
          const fadeImage = image.cloneNode();
          fadeImage.classList.add("rotation-outgoing");
          fadeImage.setAttribute("aria-hidden", "true");
          fadeImage.alt = "";
          fadeImage.loading = "eager";
          image.after(fadeImage);
          outgoing = fadeImage;
          const fade = fadeImage.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 300,
            easing: "ease-in-out",
          });
          fade.onfinish = () => {
            if (outgoing === fadeImage) removeOutgoing();
          };
        }
        current = next;
        currentDescription = photos[current].description;
        image.alt = galleryText(currentDescription);
        image.src = photos[current].path;
        if (link) link.dataset.galleryIndex = String(current);
        return;
      }
    }

    function paintRotation() {
      const action = paused ? "繼續" : "暫停";
      const name = rotation.dataset.photoRotation;
      button.dataset.rotationState = paused ? "paused" : "playing";
      button.textContent = galleryText(action);
      button.setAttribute("aria-label", window.portfolioLanguage?.isKorean
        ? `${galleryText(name)} 슬라이드쇼 ${galleryText(action)}`
        : `${action}${name}輪播`);
    }

    document.addEventListener("portfolio-language-change", () => {
      image.alt = galleryText(currentDescription);
      paintRotation();
    });

    function syncRotation() {
      clearInterval(timer);
      paintRotation();
      if (!showing || paused || document.hidden) return;

      preloaded ??= photos.map(({ path }) => {
        const slide = new Image();
        slide.src = path;
        return slide;
      });
      timer = setInterval(advance, intervalMs);
    }

    button.hidden = false;
    button.addEventListener("click", () => {
      paused = !paused;
      syncRotation();
    });
    reducedMotion.addEventListener("change", (event) => {
      paused = event.matches;
      if (paused) removeOutgoing();
      syncRotation();
    });
    document.addEventListener("visibilitychange", syncRotation);

    new IntersectionObserver(([entry]) => {
      showing = entry.isIntersecting;
      syncRotation();
    }, { threshold: 0.2 }).observe(rotation);
    syncRotation();
  }
})();
