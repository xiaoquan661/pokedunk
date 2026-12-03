/**
 * platform/cloud-save.js —— Lamps 云存档（自动同步）
 *
 * - 本地仍由 localStorage 即时写入，云端 2 秒防抖上传；
 * - 启动时先取云端进度：云端比本地新才覆盖本地并重载一次；
 * - 云端未就绪/不可用时保持纯本地存档，不影响游戏运行；
 * - 只同步进度键，不覆盖本机的声音与设置偏好。
 */
(function (global) {
  "use strict";

  var KEYS = [
    "pokedunk.save.v1",
    "pokedunk.save.bak",
    "pokedunk.achv.v1",
    "pokedunk.daily.v1",
    "pokedunk.adCaps",
    "pokedunk.addouble.v1",
  ];
  var SYNC_KEY = "pokedunk.cloudSync.v1";
  var LOOP_GUARD = "pokedunkCloudRestore";
  var DEBOUNCE_MS = 2000;

  var flushTimer = null;
  var ready = false;      // 云端恢复完成前不上传，避免旧本地档覆盖云端
  var syncing = false;
  var lastError = "";
  var restoreResolve = null;
  var restorePromise = new Promise(function (resolve) { restoreResolve = resolve; });

  function finishRestore() {
    if (restoreResolve) {
      var resolve = restoreResolve;
      restoreResolve = null;
      resolve();
    }
  }

  function inIframe() {
    try { return global.parent !== global; } catch (e) { return false; }
  }

  function hasLampsSdkUa() {
    try {
      return String((global.navigator && global.navigator.userAgent) || "").indexOf("LampsSDK") !== -1;
    } catch (e) {
      return false;
    }
  }

  function platform() {
    return global.LampsPlatform &&
      typeof global.LampsPlatform.saveGameProgress === "function" &&
      typeof global.LampsPlatform.getGameProgress === "function"
      ? global.LampsPlatform
      : null;
  }

  function available() {
    // 安卓 Lamps WebView 可能是顶层页面（不在 iframe 内），但 UA 带 LampsSDK；
    // 网页端则仍在 iframe 中由父页面提供 LampsPlatform。
    return !!platform() && (hasLampsSdkUa() || inIframe());
  }

  function now() { return Date.now(); }

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  function read(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }

  function write(key, value) {
    try { global.localStorage.setItem(key, String(value)); return true; } catch (e) { return false; }
  }

  function pack() {
    var d = {};
    for (var i = 0; i < KEYS.length; i++) {
      var v = read(KEYS[i]);
      if (v != null) d[KEYS[i]] = v;
    }
    return { v: 1, savedAt: now(), d: d };
  }

  function setLastSync(ts) {
    write(SYNC_KEY, String(ts || 0));
  }

  function lastSync() {
    return num(read(SYNC_KEY));
  }

  function push() {
    if (!available()) {
      return Promise.resolve({ ok: false, message: "当前环境不支持云存档" });
    }
    syncing = true;
    lastError = "";
    var payload = pack();
    return Promise.resolve()
      .then(function () { return platform().saveGameProgress(payload); })
      .then(function (res) {
        // 平台约定：成功写入时 data 为 { _id, action }；data 为 null 表示未写入
        if (res && res.ok && res.data) {
          setLastSync(payload.savedAt);
          return { ok: true, savedAt: payload.savedAt };
        }
        lastError = (res && res.message) || "云端未写入";
        return { ok: false, message: lastError };
      })
      .catch(function (err) {
        lastError = err && err.message ? err.message : String(err);
        return { ok: false, message: lastError };
      })
      .then(function (result) {
        syncing = false;
        return result;
      });
  }

  function flush() {
    if (!ready) return;
    if (flushTimer) {
      try { global.clearTimeout(flushTimer); } catch (e) {}
      flushTimer = null;
    }
    return push();
  }

  function scheduleFlush() {
    if (!ready || flushTimer) return;
    flushTimer = global.setTimeout(function () {
      flushTimer = null;
      push();
    }, DEBOUNCE_MS);
  }

  function restore() {
    if (!available()) {
      ready = true;
      finishRestore();
      return;
    }
    var done = false;
    try { done = global.sessionStorage.getItem(LOOP_GUARD) === "1"; } catch (e) {}
    if (done) {
      ready = true;
      finishRestore();
      return;
    }

    platform().getGameProgress()
      .then(function (res) {
        if (!res || !res.ok || !res.data || !res.data.record) {
          ready = true;
          finishRestore();
          if (!lastSync()) push();
          return;
        }
        var cloud = res.data.record.gamePayload;
        if (!cloud || typeof cloud !== "object" || !cloud.d) {
          ready = true;
          finishRestore();
          if (!lastSync()) push();
          return;
        }

        var localAt = lastSync();
        var cloudAt = num(cloud.savedAt);
        if (cloudAt <= localAt) {
          ready = true;
          finishRestore();
          if (!localAt) push();
          return;
        }

        var touched = false;
        for (var k in cloud.d) {
          if (!Object.prototype.hasOwnProperty.call(cloud.d, k)) continue;
          if (KEYS.indexOf(k) === -1) continue;
          if (write(k, cloud.d[k])) touched = true;
        }
        if (!touched) {
          ready = true;
          finishRestore();
          return;
        }
        setLastSync(cloudAt);
        try { global.sessionStorage.setItem(LOOP_GUARD, "1"); } catch (e) {}
        global.location.reload();
      })
      .catch(function (err) {
        lastError = err && err.message ? err.message : String(err);
        ready = true;
        finishRestore();
      });
  }

  // 拦截进度键写入，触发防抖上传（恢复完成前 ready=false，不会反向上传）
  try {
    var rawSet = global.localStorage.setItem.bind(global.localStorage);
    global.localStorage.setItem = function (k, v) {
      rawSet(k, v);
      if (KEYS.indexOf(k) !== -1) scheduleFlush();
    };
  } catch (e) {}

  try {
    global.document.addEventListener("visibilitychange", function () {
      if (global.document.visibilityState === "hidden") flush();
    });
    global.addEventListener("pagehide", function () { flush(); });
  } catch (e) {}

  global.PokedunkCloudSave = {
    available: available,
    status: function () {
      return {
        available: available(),
        ready: ready,
        syncing: syncing,
        lastSync: lastSync(),
        error: lastError,
      };
    },
    markDirty: scheduleFlush,
    syncNow: function () {
      // 等待开机恢复结束，避免手动上传把旧的空档覆盖到云端
      return restorePromise.then(function () {
        ready = true;
        return flush() || Promise.resolve({ ok: false, message: "云端同步失败" });
      });
    },
  };

  restore();
})(typeof window !== "undefined" ? window : globalThis);
