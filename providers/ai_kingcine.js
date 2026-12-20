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
var MIN_HEIGHT = 2160;
var ADDON_ROOT = "https://109-111-47-75.sslip.io";
function fetchJson(url, headers) {
  return __async(this, null, function* () {
    var response = yield fetch(url, { headers: Object.assign({ "User-Agent": CHROME_UA }, headers || {}) });
    if (!response || !response.ok) return null;
    return yield response.json();
  });
}
function fetchIdentity(tmdbId, type) {
  return __async(this, null, function* () {
    var url = "https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=439c478a771f35c05022f9feabcca01c&language=en-US&append_to_response=external_ids";
    var data = yield fetchJson(url, {});
    if (!data) return null;
    var external = data.external_ids || {};
    var date = data.release_date || data.first_air_date || "";
    return {
      title: data.title || data.name || "TMDB " + tmdbId,
      year: date.slice(0, 4),
      imdbId: external.imdb_id || data.imdb_id || ""
    };
  });
}
function subtitleList(items) {
  var out = [];
  var seen = {};
  for (var i = 0; i < (items || []).length; i++) {
    var item = items[i];
    if (!item || !item.url || seen[item.url]) continue;
    seen[item.url] = true;
    out.push({
      url: item.url,
      lang: item.lang || item.language || "en",
      label: item.label || item.lang || item.language || "EN"
    });
  }
  return out;
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "series";
    var identity = yield fetchIdentity(tmdbId, mediaType === "movie" ? "movie" : "tv");
    if (!identity || !identity.imdbId) return [];
    var endpointId = identity.imdbId + (type === "series" ? ":" + (season || 1) + ":" + (episode || 1) : "");
    var endpoint = ADDON_ROOT + "/stream/" + type + "/" + encodeURIComponent(endpointId) + ".json";
    var payload = yield fetchJson(endpoint, {
      Accept: "application/json",
      Referer: "https://109-111-47-75.sslip.io/",
      Origin: "https://109-111-47-75.sslip.io"
    });
    var streams = payload && Array.isArray(payload.streams) ? payload.streams : [];
    var out = [];
    for (var i = 0; i < streams.length; i++) {
      var source = streams[i];
      if (!source || !source.url || !/4k|2160/i.test(source.name || "")) continue;
      var audioLabel = /Dual|Dublado|🇧🇷/.test(source.title || "") ? "Dual Audio" : "Original";
      var server = ((source.title || "").match(/Servidor:\s*([^\n]+)/) || [])[1] || "King Cine";
      var headers = Object.assign({}, source.headers || {});
      if (/grey58\.top/i.test(source.url)) {
        headers["User-Agent"] = "VLC/3.0.21 LibVLC/3.0.21";
        headers["Accept"] = "*/*";
      }
      var richTitle = [
        "King Cine | 4K | HLS VOD",
        "\u{1F3AC} " + identity.title + (identity.year ? " \xB7 " + identity.year : ""),
        "\u{1F39E}\uFE0F 4K \xB7 HLS VOD | \u{1F3A7} " + audioLabel + " \xB7 " + server,
        "\u{1F310} King Cine \xB7 MHTA DINAMIK RESOLVER",
        "\u{1F6F0}\uFE0F " + String(source.name || "King Cine").replace(/\s+/g, " ").trim() + (source.title ? " \xB7 \u2139\uFE0F " + String(source.title).split("\n").filter(Boolean).slice(-2).join(" | ") : "") + (source.subtitles && source.subtitles.length ? " \xB7 \u{1F4AC} Altyaz\u0131 " + source.subtitles.length : "")
      ].join("\n");
      out.push({
        name: "\u{1F7E2} King Cine | 4K | \u{1F310} HLS VOD",
        title: richTitle,
        description: richTitle,
        size: richTitle,
        url: source.url,
        quality: "4K",
        type: "hls",
        isM3u8: true,
        provider: "King Cine",
        language: /Dublado|🇧🇷/.test(source.title || "") ? "pt-BR" : "original",
        headers,
        behaviorHints: { notWebReady: true, proxyHeaders: { request: headers } },
        subtitles: subtitleList(source.subtitles),
        _rank: 3e4 - i
      });
    }
    out.sort(function(a, b) {
      return b._rank - a._rank;
    });
    out.forEach(function(item) {
      delete item._rank;
    });
    return out;
  });
}
module.exports = { getStreams };
