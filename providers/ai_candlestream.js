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
    var response = yield fetch("https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=439c478a771f35c05022f9feabcca01c&language=en-US&append_to_response=external_ids");
    if (!response || !response.ok) return { title: "", year: "", imdbId: "" };
    var data = yield response.json();
    var date = data.release_date || data.first_air_date || "";
    return {
      title: data.title || data.name || "",
      year: date.slice(0, 4),
      imdbId: data.external_ids && data.external_ids.imdb_id || ""
    };
  });
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "tv";
    var identity = yield fetchIdentity(tmdbId, type);
    var playerRef = type === "movie" ? "https://candlestream.xyz/player/v2/" + tmdbId : "https://candlestream.xyz/player/v2/tv/" + tmdbId + "/" + (season || 1) + "/" + (episode || 1);
    playerRef += "?title=" + encodeURIComponent(identity.title);
    var headers = {
      Referer: playerRef,
      Origin: "https://candlestream.xyz",
      Accept: "application/json",
      "x-candlestream-client": "web",
      "sec-ch-ua-platform": "Windows",
      "sec-ch-ua-mobile": "?0"
    };
    var params = [
      "id=" + encodeURIComponent(tmdbId),
      "type=" + type,
      "season=" + (season || 1),
      "episode=" + (episode || 1),
      "api=purstream",
      "noAutoFallback=1",
      "title=" + encodeURIComponent(identity.title),
      "year=" + encodeURIComponent(identity.year),
      "imdbId=" + encodeURIComponent(identity.imdbId),
      "playbackCheck=1"
    ].join("&");
    var data = yield fetchJson("https://candlestream.xyz/api/candle-source?" + params, headers);
    var sources = data && Array.isArray(data.sources) ? data.sources : [];
    var out = [];
    for (var i = 0; i < sources.length; i++) {
      var source = sources[i];
      var height = Number(source.resolution || source.quality || 0);
      var url = source.proxiedUrl || source.url;
      if (!url) continue;
      var mediaHeaders = {
        Referer: playerRef,
        Origin: "https://candlestream.xyz",
        Accept: "*/*",
        "x-candlestream-client": "web",
        "sec-ch-ua-platform": "Windows",
        "sec-ch-ua-mobile": "?0"
      };
      if (height < MIN_HEIGHT) continue;
      var quality = height >= 2160 ? "4K" : height + "p";
      var sourceLabel = source.provider || source.label || source.name || "Purstream";
      var sourceInfo = data.upstream && data.upstream.provider || "Purstream";
      var richTitle = [
        "CandleStream | " + quality + " | HLS VOD",
        "\u{1F3AC} " + (identity.title || "TMDB " + tmdbId) + (identity.year ? " \xB7 " + identity.year : ""),
        "\u{1F39E}\uFE0F " + quality + " \xB7 HLS VOD | \u{1F3A7} " + (source.language || "Original"),
        "\u{1F310} CandleStream \xB7 " + sourceInfo,
        "\u{1F6F0}\uFE0F " + sourceLabel + " \xB7 \u{1F4E6} HLS/VOD"
      ].join("\n");
      out.push({
        name: "\u{1F7E2} CandleStream | " + quality + " | \u{1F310} HLS VOD",
        title: richTitle,
        description: richTitle,
        size: richTitle,
        url,
        quality,
        type: "hls",
        isM3u8: true,
        provider: "CandleStream",
        language: source.language || source.lang || "en",
        headers: mediaHeaders,
        behaviorHints: { notWebReady: true, proxyHeaders: { request: mediaHeaders } },
        subtitles: []
      });
    }
    return out;
  });
}
module.exports = { getStreams };
