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
    var response = yield fetch(url, { headers: Object.assign({ "User-Agent": CHROME_UA }, headers || {}) });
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
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "tv";
    var identity = yield fetchIdentity(tmdbId, type);
    var route = "/Zelos/" + type + "/" + tmdbId + (type === "tv" ? "/" + (season || 1) + "/" + (episode || 1) : "");
    var headers = { Referer: "https://svstream.cc/", Origin: "https://svstream.cc" };
    var data = yield fetchJson("https://streamstart.cfd" + route + "?verify=false&b=svstream", headers);
    var providers = data && Array.isArray(data.providers) ? data.providers : [];
    var subtitles = (data && Array.isArray(data.subtitles) ? data.subtitles : []).map(function(s) {
      return { url: s.url, lang: s.lang || "en", label: s.lang || "EN" };
    });
    var out = [];
    for (var i = 0; i < providers.length; i++) {
      var qualities = providers[i].qualities || providers[i].sources || [];
      for (var j = 0; j < qualities.length; j++) {
        var item = qualities[j];
        var height = Number(item && (item.height || String(item.quality || "").replace(/[^\d]/g, ""))) || 0;
        if (!item || !item.url || height < MIN_HEIGHT) continue;
        var quality = height >= 2160 ? "4K" : height + "p";
        var codec = item.codec ? String(item.codec).toUpperCase() : "";
        var server = providers[i].provider || providers[i].name || providers[i].server || "Zelos";
        var richTitle = [
          "SvStream | " + quality + " | HLS",
          "\u{1F3AC} " + identity.title + (identity.year ? " \xB7 " + identity.year : ""),
          "\u{1F39E}\uFE0F " + quality + (codec ? " \xB7 " + codec : "") + " \xB7 HLS | \u{1F3A7} " + (item.language || item.lang || "Original"),
          "\u{1F310} SvStream \xB7 " + server,
          "\u{1F6F0}\uFE0F " + server + (subtitles.length ? " \xB7 \u{1F4AC} Altyaz\u0131 " + subtitles.length : "")
        ].join("\n");
        out.push({
          name: "\u{1F7E2} SvStream | " + quality + " | \u{1F310} HLS",
          title: richTitle,
          description: richTitle,
          size: richTitle,
          url: item.url,
          quality,
          type: "hls",
          isM3u8: true,
          provider: "SvStream",
          language: item.language || item.lang || "en",
          headers,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: headers } },
          subtitles,
          _rank: 2e4 + height
        });
      }
    }
    out.sort(function(a, b) {
      return b._rank - a._rank;
    });
    out.forEach(function(x) {
      delete x._rank;
    });
    return out;
  });
}
module.exports = { getStreams };
