(() => {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  if (hadController) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    }, { once: true });
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).then((registration) => {
      registration.update().catch(() => {});
    }).catch(() => {
      // The game remains playable when offline caching is unavailable.
    });
  }, { once: true });
})();

