// Ins.av Surge Adapter (Auto-sync & Local Cache)
(() => {
  function utf8Decode(u8) {
    let out = "", i = 0, len = u8.length;
    const chunk = [];
    while (i < len) {
      let c = u8[i++];
      if (c < 0x80) {
        chunk.push(c);
      } else if ((c & 0xe0) === 0xc0) {
        chunk.push(((c & 0x1f) << 6) | (u8[i++] & 0x3f));
      } else if ((c & 0xf0) === 0xe0) {
        chunk.push(((c & 0x0f) << 12) | ((u8[i++] & 0x3f) << 6) | (u8[i++] & 0x3f));
      } else {
        const cp = (((c & 0x07) << 18) | ((u8[i++] & 0x3f) << 12) | ((u8[i++] & 0x3f) << 6) | (u8[i++] & 0x3f)) - 0x10000;
        chunk.push(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
      if (chunk.length >= 8192) {
        out += String.fromCharCode.apply(null, chunk);
        chunk.length = 0;
      }
    }
    if (chunk.length) out += String.fromCharCode.apply(null, chunk);
    return out;
  }

  function isBinaryImage(u8) {
    if (!u8 || u8.length < 4) return false;
    if (u8[0] === 0xff && u8[1] === 0xd8) return true;
    if (u8[0] === 0x89 && u8[1] === 0x50) return true;
    if (u8[0] === 0x47 && u8[1] === 0x49) return true;
    if (u8.length >= 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[8] === 0x57) return true;
    return false;
  }

  const surgePrefs = {
    valueForKey(key) {
      return $persistentStore.read(String(key));
    },
    setValueForKey(val, key) {
      return $persistentStore.write(String(val), String(key));
    }
  };

  const surgeTask = {
    fetch(req) {
      return new Promise((resolve, reject) => {
        const method = String(req.method || "GET").toLowerCase();
        const fn = $httpClient[method] || $httpClient.get;
        const opts = {
          url: req.url,
          headers: req.headers || {},
          timeout: Math.max(1, Math.ceil((req.timeout || 6500) / 1000)),
          "binary-mode": true,
          "auto-redirect": !(req.opts && req.opts.redirection === false),
          "auto-cookie": !(req.opts && req.opts["auto-cookie"] === false)
        };
        if (req.body !== undefined) opts.body = req.body;
        fn.call($httpClient, opts, (err, resp, data) => {
          if (err || !resp) return reject(new Error(String(err || "Network Error")));
          const statusCode = Number(resp.status || resp.statusCode || 200);
          let body = "";
          let bodyBytes = undefined;
          if (typeof data === "string") {
            body = data;
          } else if (data) {
            const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
            bodyBytes = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
            body = (isBinaryImage(u8) && u8.byteLength <= 5 * 1024 * 1024) ? "" : utf8Decode(u8);
          }
          resolve({
            statusCode,
            status: "HTTP/1.1 " + statusCode + " OK",
            headers: resp.headers || {},
            body,
            bodyBytes
          });
        });
      });
    }
  };

  function surgeDone(res) {
    if (res && !res.response && (res.status !== undefined || res.body !== undefined)) {
      const m = String(res.status || "200").match(/(\d{3})/);
      const status = m ? Number(m[1]) : 200;
      return $done({
        response: {
          status,
          headers: res.headers || { "Content-Type": "application/json; charset=utf-8" },
          body: res.body !== undefined ? res.body : ""
        }
      });
    }
    return $done(res);
  }

  const REMOTE_URL = "https://ddgksf2013.top/scripts/insav.vip.js";
  const CODE_KEY = "insav.surge.script.code.v1";
  const TIME_KEY = "insav.surge.script.time.v1";
  const TTL_MS = 6 * 3600 * 1000;

  function runCore(code) {
    const runner = new Function("$request", "$done", "$prefs", "$task", code);
    runner($request, surgeDone, surgePrefs, surgeTask);
  }

  function fetchRemote(onSuccess, onError) {
    $httpClient.get(
      {
        url: REMOTE_URL,
        timeout: 15,
        headers: { "User-Agent": "Quantumult%20X/1.5.2 (iPhone15,3; iOS 17.5.1)" }
      },
      (err, resp, data) => {
        const status = resp && Number(resp.status || resp.statusCode || 0);
        if (!err && status === 200 && typeof data === "string" && data.length > 1000) {
          $persistentStore.write(data, CODE_KEY);
          $persistentStore.write(String(Date.now()), TIME_KEY);
          onSuccess(data);
        } else {
          onError(err || ("HTTP " + status));
        }
      }
    );
  }

  const cachedCode = $persistentStore.read(CODE_KEY);
  const cachedTime = Number($persistentStore.read(TIME_KEY) || "0");
  const isFresh = cachedCode && cachedCode.length > 1000 && (Date.now() - cachedTime < TTL_MS);

  if (isFresh) {
    try {
      runCore(cachedCode);
      return;
    } catch (e) {}
  }

  fetchRemote(
    (code) => {
      try {
        runCore(code);
      } catch (e) {
        surgeDone({ status: "HTTP/1.1 500 Internal Server Error", body: JSON.stringify({ error: { message: String(e) } }) });
      }
    },
    (err) => {
      if (cachedCode && cachedCode.length > 1000) {
        try {
          runCore(cachedCode);
          return;
        } catch (e) {}
      }
      surgeDone({ status: "HTTP/1.1 502 Bad Gateway", body: JSON.stringify({ error: { message: "脚本拉取失败: " + err } }) });
    }
  );
})();
