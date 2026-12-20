var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
var MIN_HEIGHT = 1440;
function fetchJson(url, headers) {
  return __async(this, null, function* () {
    var response = yield fetch(url, { credentials: "include", headers: Object.assign({ "User-Agent": CHROME_UA }, headers || {}) });
    if (!response || !response.ok) return null;
    return yield response.json();
  });
}
function fetchIdentity(tmdbId, type) {
  return __async(this, null, function* () {
    var response = yield fetch("https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=439c478a771f35c05022f9feabcca01c&language=en-US");
    if (!response || !response.ok) return { title: "TMDB " + tmdbId, year: "" };
    var data = yield response.json();
    return {
      title: data.title || data.name || "TMDB " + tmdbId,
      year: String(data.release_date || data.first_air_date || "").slice(0, 4)
    };
  });
}
function fetchHeight(url, headers) {
  return __async(this, null, function* () {
    try {
      var response = yield fetch(url, { headers: Object.assign({}, headers || {}, { Accept: "application/vnd.apple.mpegurl,application/json,*/*" }) });
      if (!response || !response.ok) return 0;
      var text = yield response.text();
      if (!text || text.indexOf("#EXTM3U") !== 0) return 0;
      var maxHeight = 0;
      var match;
      var re = /RESOLUTION=\d+x(\d+)/g;
      while (match = re.exec(text)) maxHeight = Math.max(maxHeight, Number(match[1]) || 0);
      return maxHeight;
    } catch (e) {
      return 0;
    }
  });
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "tv";
    if (type !== "movie") return [];
    var identity = yield fetchIdentity(tmdbId, type);
    var route = type === "movie" ? "/api/stream/movie/" + tmdbId : "/api/stream/tv/" + tmdbId + "/" + (season || 1) + "/" + (episode || 1);
    var headers = {
      Referer: "https://thugtv.cc/",
      Origin: "https://thugtv.cc",
      Accept: "application/json",
      "sec-ch-ua-platform": "Windows",
      "sec-ch-ua-mobile": "?0"
    };
    var data = yield fetchJson("https://thugtv.cc" + route, headers);
    var sources = data && Array.isArray(data.sources) ? data.sources : [];
    var out = [];
    for (var i = 0; i < sources.length; i++) {
      var source = sources[i];
      if (!source || source.type === "embed") continue;
      var resolved = source;
      var isMovieBox = source.id === "server-direct-moviebox" || /moviebox|velvet/i.test(source.name || "");
      if (isMovieBox) {
        var movieBoxResponse = yield fetchJson("https://thugtv.cc/api/stream/direct/moviebox/movie/" + tmdbId, headers);
        resolved = movieBoxResponse && movieBoxResponse.source ? movieBoxResponse.source : source;
      } else if ((!source.url || !/^https?:/i.test(source.url)) && source.resolvePath) {
        var directResponse = yield fetchJson("https://thugtv.cc/api" + source.resolvePath, headers);
        resolved = directResponse && directResponse.source ? directResponse.source : directResponse || source;
      }
      var urls = [];
      if (resolved.url) urls.push({ url: resolved.url, quality: resolved.quality || source.quality });
      if (Array.isArray(resolved.qualityVariants)) {
        for (var j = 0; j < resolved.qualityVariants.length; j++) {
          urls.push({ url: resolved.qualityVariants[j].url, quality: resolved.qualityVariants[j].label });
        }
      }
      for (var k = 0; k < urls.length; k++) {
        var item = urls[k];
        var height = Number(String(item.quality || "").replace(/[^\d]/g, "")) || 0;
        var measuredHeight = yield fetchHeight(item.url, headers);
        if (measuredHeight > height) height = measuredHeight;
        if (!item.url || height < MIN_HEIGHT) continue;
        var richTitle = [
          "ThugTV Film 4K | 4K | HEVC HLS",
          "\u{1F3AC} " + identity.title + (identity.year ? " \xB7 " + identity.year : ""),
          "\u{1F39E}\uFE0F 4K \xB7 HEVC HLS VOD | \u{1F3A7} Ayr\u0131 Ses",
          "\u{1F310} ThugTV \xB7 YALNIZ F\u0130LM",
          "\u{1F6F0}\uFE0F " + (resolved.name || source.name || "MovieBox") + ((resolved.subtitles || source.subtitles || []).length ? " \xB7 \u{1F4AC} Altyaz\u0131 " + (resolved.subtitles || source.subtitles || []).length : "")
        ].join("\n");
        out.push({
          name: "\u{1F7E2} ThugTV Film 4K | 4K | \u{1F310} HLS",
          title: richTitle,
          description: richTitle,
          size: richTitle,
          url: item.url,
          quality: "4K",
          type: "hls",
          isM3u8: true,
          provider: "ThugTV Film 4K",
          language: "en",
          headers,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: headers } },
          subtitles: (resolved.subtitles || source.subtitles || []).map(function(s) {
            return { url: s.url, lang: s.lang || s.language || "en", label: s.label || s.lang || "EN" };
          })
        });
      }
    }
    return out;
  });
}
module.exports = { getStreams };
