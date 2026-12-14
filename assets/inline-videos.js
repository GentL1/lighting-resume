"use strict";

(() => {
  const template = document.querySelector("#inline-video-player");
  const localFile = location.protocol === "file:";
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
      const labelElement = panel.querySelector(".video-name");
      const youtubeLink = panel.querySelector(".youtube-link");
      const stopButton = panel.querySelector(".video-stop");
      youtubeLink.href = "https://www.youtube.com/watch?v=" + id;
      stopButton.addEventListener("click", () => {
        stopPlayback({ restoreFocus: true });
      });

      if (localFile) {
        // Browsers do not send an HTTP Referer from file:// pages.
        const notice = document.createElement("p");
        notice.className = "video-status";
        notice.textContent = "本機 HTML 預覽請在 YouTube 觀看完整版，或使用網頁版播放器。";
        panel.querySelector(".video-still").replaceWith(notice);

        const section = button.closest(".video-pair") ?? button.closest(".video-group");
        const anchor = section?.getAttribute("aria-labelledby") ||
          section?.querySelector("h3[id]")?.id || "videos";
        const websiteLink = document.createElement("a");
        websiteLink.className = "text-link";
        websiteLink.href = "https://gentl1.github.io/lighting-resume/#" + anchor;
        websiteLink.textContent = "前往網頁版";
        labelElement.replaceWith(websiteLink);
        stopButton.textContent = "關閉提示";
      } else {
        player.title = song ? song + "｜" + label : label;
        player.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&playsinline=1";
        labelElement.textContent = label;
        button.hidden = true;
      }

      button.after(panel);
      activePlayback = { button, panel };
      const focusTarget = localFile ? youtubeLink : player;
      focusTarget.focus({ preventScroll: true });
    });
  }
})();
