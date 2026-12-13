+"use strict";

(() => {
  const dialog = document.querySelector("#video-player");
  const title = dialog.querySelector("#video-title");
  const player = dialog.querySelector("iframe");
  const youtubeLink = dialog.querySelector(".youtube-link");

  for (const button of document.querySelectorAll("[data-youtube-id]")) {
    button.disabled = false;
    button.addEventListener("click", () => {
      const id = button.dataset.youtubeId;
      const label = button.querySelector(".video-name").textContent;
      const song = button.closest(".video-pair")?.querySelector("h4").textContent;
      title.textContent = song ? `${song}｜${label}` : label;
      player.title = title.textContent;
      youtubeLink.href = `https://www.youtube.com/watch?v=${id}`;
      dialog.showModal();
      player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    });
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) player.removeAttribute("src");
  });
})();
