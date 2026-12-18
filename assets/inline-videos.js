"use strict";

(() => {
  const template = document.querySelector("#inline-video-player");
  // The document protocol alone determines whether this is a direct file preview.
  const localFile = window.location.protocol === "file:";
  let activePlayback;
  let apiRequest;
  const translate = (text) => window.portfolioLanguage?.translate(text) ?? text;


  const errorMessages = {
    2: ["影片參數無效。", "동영상 매개변수가 올바르지 않습니다."],
    5: ["HTML5 播放器發生錯誤。", "HTML5 플레이어 오류가 발생했습니다."],
    100: ["影片不存在、已移除或設為私人。", "동영상이 없거나 삭제되었거나 비공개 상태입니다."],
    101: ["影片擁有者不允許內嵌播放。", "동영상 소유자가 외부 삽입 재생을 허용하지 않습니다."],
    150: ["影片擁有者不允許內嵌播放。", "동영상 소유자가 외부 삽입 재생을 허용하지 않습니다."],
    153: ["YouTube 未收到 Referer 或等效的網站識別資訊。", "YouTube가 Referer 또는 이에 해당하는 사이트 식별 정보를 받지 못했습니다."],
  };
  const playbackMessages = {
    opening: ["正在載入播放器…", "플레이어를 불러오는 중…"],
    ready: ["播放器已就緒。若未自動播放，請點擊播放器內的播放鍵。", "플레이어가 준비되었습니다. 자동으로 시작되지 않으면 재생 버튼을 눌러 주세요."],
    buffering: ["影片緩衝中…", "동영상을 버퍼링하는 중…"],
    blocked: ["瀏覽器阻擋了自動播放。請點擊播放器內的播放鍵。", "브라우저가 자동 재생을 차단했습니다. 플레이어의 재생 버튼을 눌러 주세요."],
    unconfirmed: ["目前無法取得播放狀態。請在播放器內查看，或使用 YouTube 連結。", "현재 재생 상태를 확인할 수 없습니다. 플레이어를 확인하거나 YouTube 링크를 이용해 주세요."],
  };
  const localized = ([zh, ko]) => window.portfolioLanguage?.isKorean ? ko : zh;

  function loadPlayerApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    apiRequest ??= new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      const previous = window.onYouTubeIframeAPIReady;
      const onReady = () => {
        finish(window.YT?.Player ? window.YT : null);
        previous?.();
      };
      const timeout = setTimeout(() => finish(null), 4000);
      function finish(api) {
        clearTimeout(timeout);
        if (window.onYouTubeIframeAPIReady === onReady) {
          window.onYouTubeIframeAPIReady = previous;
        }
        if (!api) script.remove();
        resolve(api);
      }
      window.onYouTubeIframeAPIReady = onReady;
      script.addEventListener("error", () => finish(null), { once: true });
      document.head.append(script);
    }).then((api) => {
      if (!api) apiRequest = undefined;
      return api;
    });
    return apiRequest;
  }

  async function startEmbed(playback, id) {
    const api = await loadPlayerApi();
    if (activePlayback !== playback) return;

    const url = new URL("https://www.youtube-nocookie.com/embed/" + id);
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("playsinline", "1");
    if (api) {
      url.searchParams.set("enablejsapi", "1");
      url.searchParams.set("origin", window.location.origin);
    }
    playback.player.src = url.href;

    function setState(state, errorCode) {
      if (activePlayback !== playback) return;
      clearTimeout(playback.readyTimeout);
      if (playback.state === "error" && state !== "error" && state !== "playing") return;
      playback.state = state;
      playback.errorCode = errorCode;
      updatePlaybackLabels();
    }

    if (!api) {
      setState("unconfirmed");
      return;
    }

    try {
      playback.readyTimeout = setTimeout(() => setState("unconfirmed"), 12000);
      playback.controller = new api.Player(playback.player, {
        events: {
          onReady: () => {
            if (playback.state === "opening" || playback.state === "unconfirmed") setState("ready");
          },
          onStateChange: ({ data }) => {
            switch (data) {
              case api.PlayerState.PLAYING: setState("playing"); break;
              case api.PlayerState.PAUSED: setState("paused"); break;
              case api.PlayerState.BUFFERING: setState("buffering"); break;
              case api.PlayerState.ENDED: setState("ended"); break;
              case api.PlayerState.CUED: setState("ready"); break;
            }
          },
          onAutoplayBlocked: () => setState("blocked"),
          onError: ({ data }) => setState("error", data),
        },
      });
    } catch {
      setState("unconfirmed");
    }
  }

  function updatePlaybackLabels() {
    if (!activePlayback) return;
    const { button, player, labelElement, youtubeLink, stopButton, fallback, status, state, errorCode } = activePlayback;
    youtubeLink.textContent = translate("在 YouTube 開啟 ↗");
    stopButton.textContent = fallback ? translate("關閉提示")
      : state === "playing" || state === "paused" || state === "buffering" ? translate("停止播放")
      : localized(["關閉播放器", "플레이어 닫기"]);
    if (fallback) {
      const { notice, websiteLink, websiteUrl } = fallback;
      notice.textContent = translate("本機 HTML 預覽請在 YouTube 觀看完整版，或使用網頁版播放器。");
      websiteLink.textContent = translate("前往網頁版");
      const url = new URL(websiteUrl);
      if (window.portfolioLanguage?.isKorean) url.searchParams.set("lang", "ko");
      websiteLink.href = url.href;
      return;
    }

    const label = button.querySelector(".video-name").textContent;
    const song = button.closest(".video-pair")?.querySelector("h4").textContent;
    labelElement.textContent = label;
    player.title = song ? song + "｜" + label : label;
    if (state === "error") {
      const reason = localized(errorMessages[errorCode] ?? [
        "YouTube 回報播放錯誤。", "YouTube에서 재생 오류가 발생했습니다.",
      ]);
      const code = Number.isInteger(errorCode) ? ` (Error ${errorCode})` : "";
      status.textContent = reason + code;
    } else {
      status.textContent = Object.hasOwn(playbackMessages, state) ? localized(playbackMessages[state]) : "";
    }
    status.hidden = !status.textContent;
  }

  document.addEventListener("portfolio-language-change", updatePlaybackLabels);

  function stopPlayback({ restoreFocus = false } = {}) {
    if (!activePlayback) return;
    const { button, panel, controller, readyTimeout } = activePlayback;
    activePlayback = undefined;
    clearTimeout(readyTimeout);
    controller?.destroy();
    panel.remove();
    button.hidden = false;
    if (restoreFocus) button.focus({ preventScroll: true });
  }

  for (const button of document.querySelectorAll("[data-youtube-id]")) {
    button.disabled = false;
    button.addEventListener("click", () => {
      stopPlayback();

      const id = button.dataset.youtubeId;
      const panel = template.content.firstElementChild.cloneNode(true);
      const player = panel.querySelector("iframe");
      const labelElement = panel.querySelector(".video-name");
      const youtubeLink = panel.querySelector(".youtube-link");
      const stopButton = panel.querySelector(".video-stop");
      youtubeLink.href = "https://www.youtube.com/watch?v=" + id;
      stopButton.addEventListener("click", () => {
        stopPlayback({ restoreFocus: true });
      });

      let fallback;
      let status;
      if (localFile) {
        // Browsers do not send an HTTP Referer from file:// pages.
        const notice = document.createElement("p");
        notice.className = "video-status";
        panel.querySelector(".video-still").replaceWith(notice);

        const section = button.closest(".video-pair") ?? button.closest(".video-group");
        const anchor = section?.getAttribute("aria-labelledby") ||
          section?.querySelector("h3[id]")?.id || "videos";
        const websiteLink = document.createElement("a");
        websiteLink.className = "text-link";
        const websiteUrl = new URL("https://gentl1.github.io/lighting-resume/");
        websiteUrl.hash = anchor;
        labelElement.replaceWith(websiteLink);
        fallback = { notice, websiteLink, websiteUrl };
      } else {
        status = document.createElement("p");
        status.className = "video-status";
        status.setAttribute("role", "status");
        panel.append(status);
        button.hidden = true;
      }

      button.after(panel);
      activePlayback = {
        button, panel, player, labelElement, youtubeLink, stopButton, fallback, status,
        state: "opening",
      };
      updatePlaybackLabels();
      if (!fallback) startEmbed(activePlayback, id);
      const focusTarget = localFile ? youtubeLink : player;
      focusTarget.focus({ preventScroll: true });
    });
  }
})();
