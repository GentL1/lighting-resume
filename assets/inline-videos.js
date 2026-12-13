"use strict";

(() => {
  const template = document.querySelector("#inline-video-player");
  let activePlayback;

  function stopPlayback({ restoreFocus = false } = {}) {
    if (!activePlayback) return;
    const { button, panel } = activePlayback;
    activePlayback = undefined;
    panel.remove();
    button.hidden = false;
    if (restoreFocus) button.focus({ preventScroll: true });
  }

  for (const button of document.querySelectorAll("[data-youtube-id]")) {
    button.disabled = false;
    button.addEventListener("click", () => {
      stopPlayback();

      const id = button.dataset.youtubeId;
      const label = button.querySelector(".video-name").textContent;
      const song = button.closest(".video-pair")?.querySelector("h4").textContent;
      const panel = template.content.firstElementChild.cloneNode(true);
      const player = panel.querySelector("iframe");
      player.title = song ? `${song}｜${label}` : label;
      player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`;
      panel.querySelector(".video-name").textContent = label;
      panel.querySelector(".youtube-link").href = `https://www.youtube.com/watch?v=${id}`;
      panel.querySelector(".video-stop").addEventListener("click", () => {
        stopPlayback({ restoreFocus: true });
      });

      button.after(panel);
      button.hidden = true;
      activePlayback = { button, panel };
      player.focus({ preventScroll: true });
    });
  }
})();
