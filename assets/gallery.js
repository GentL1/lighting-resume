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
    photo.alt = description;
    markCurrent(next);
    return;
  }
  if (next === current) return;

  const incoming = new Image();
  incoming.className = "gallery-photo";
  incoming.alt = description;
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

for (const link of document.querySelectorAll("[data-gallery]")) {
  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
        event.altKey || typeof gallery.showModal !== "function") return;

    event.preventDefault();
    const id = link.dataset.gallery;
    const album = albums[id];
    title.textContent = album.title;
    activePhotos = album.photos.map(([number, description], index) => {
      const file = `${id}-${String(number).padStart(2, "0")}.webp`;
      const path = index === 0 ? link.getAttribute("href") : embeddedPhotos[file] ?? `assets/images/${file}`;
      return { path, description };
    });

    const buttons = activePhotos.map(({ path, description }, position) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-thumb";
      button.setAttribute("aria-label", `第 ${position + 1} 張，${description}`);

      const image = document.createElement("img");
      image.src = path;
      image.alt = "";
      button.append(image);
      button.addEventListener("click", () => showPhoto(position));
      return button;
    });

    thumbnails.replaceChildren(...buttons);
    showPhoto(0);
    link.focus({ preventScroll: true });
    gallery.showModal();
  });
}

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

