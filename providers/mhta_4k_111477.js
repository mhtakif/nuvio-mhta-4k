var PROVIDER_NAME = "111477";
var language = "en-US";
var __nuvio_language_marker = "language=en-US";
var SERVICE_ORIGIN = "https://st.111477.xyz";
var DEFAULT_HOST = "https://a.111477.xyz/";
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept": "application/json, text/plain, */*"
};
var A111477_CACHE = globalThis.A111477_CACHE || (globalThis.A111477_CACHE = {});
var A111477_IDENTITY_CACHE = globalThis.A111477_IDENTITY_CACHE || (globalThis.A111477_IDENTITY_CACHE = {});
function base64UrlEncode(input) {
  var bytes = String(input).split("").map(function(c) {
    return c.charCodeAt(0) & 255;
  });
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = "";
  for (var i = 0; i < bytes.length; i += 3) {
    var b0 = bytes[i];
    var b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    var b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += chars.charAt(b0 >> 2);
    out += chars.charAt((b0 & 3) << 4 | b1 >> 4);
    out += i + 1 < bytes.length ? chars.charAt((b1 & 15) << 2 | b2 >> 6) : "=";
    out += i + 2 < bytes.length ? chars.charAt(b2 & 63) : "=";
  }
  return out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function manifestBaseUrl() {
  var config = DEFAULT_HOST;
  if (config.charAt(config.length - 1) !== "/") config += "/";
  config += "::sort=file-desc::limit=3";
  return SERVICE_ORIGIN + "/config/" + base64UrlEncode(config);
}
function parseQuality(label) {
  var text = String(label || "");
  if (/2160|\b4k\b|uhd/i.test(text)) return "4K";
  if (/1080/i.test(text)) return "1080p";
  if (/720/i.test(text)) return "720p";
  if (/480/i.test(text)) return "480p";
  return "HD";
}
function richCardTitle(provider, quality, container, sourceLabel, media, measuredTags) {
  var lines = [];
  var identity = media && media.title ? "\u{1F3AC} " + media.title + (media.year ? " \xB7 " + media.year : "") : "\u{1F3AC} TMDB " + media.tmdbId;
  var tech = [quality, container].concat(measuredTags || []).filter(Boolean);
  lines.push(provider + " | " + quality + " | " + container);
  lines.push(identity);
  lines.push("\u{1F39E}\uFE0F " + tech.join(" \xB7 ") + " | \u{1F3A7} G\xF6m\xFCl\xFC Ses");
  lines.push("\u{1F310} " + provider + " \xB7 EN" + (sourceLabel ? " \xB7 " + sourceLabel : ""));
  return lines.join("\n");
}
function fetchMediaIdentity(tmdbId, mediaType) {
  var key = mediaType + ":" + tmdbId;
  if (A111477_IDENTITY_CACHE[key]) return Promise.resolve(A111477_IDENTITY_CACHE[key]);
  var type = mediaType === "tv" ? "tv" : "movie";
  return fetch("https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=439c478a771f35c05022f9feabcca01c&language=en-US").then(function(r) {
    return r && r.ok ? r.json() : null;
  }).then(function(data) {
    var date = data && (data.release_date || data.first_air_date) || "";
    var media = {
      tmdbId: Number(tmdbId),
      title: data && (data.title || data.name) || "TMDB " + tmdbId,
      year: date.length >= 4 ? parseInt(date.slice(0, 4), 10) : null
    };
    A111477_IDENTITY_CACHE[key] = media;
    return media;
  }).catch(function() {
    return { tmdbId: Number(tmdbId), title: "TMDB " + tmdbId, year: null };
  });
}
function getStreams(tmdbId, mediaType, season, episode) {
  var type = mediaType === "tv" ? "tv" : "movie";
  var cacheKey = "a111477|" + type + "|" + tmdbId + "|" + (season || 1) + "|" + (episode || 1);
  var cached = A111477_CACHE[cacheKey];
  if (cached && cached.expire > Date.now()) return Promise.resolve(cached.streams);
  var id = "tmdb:" + tmdbId;
  var ep = type === "tv" ? "/stream/series/" + id + ":" + (season || 1) + ":" + (episode || 1) + ".json" : "/stream/movie/" + id + ".json";
  return fetchMediaIdentity(tmdbId, type).then(function(media) {
    return fetch(manifestBaseUrl() + ep, { headers: HEADERS }).then(function(r) {
      if (!r || !r.ok) return [];
      return r.text().then(function(text) {
        var data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          return [];
        }
        var streams = data && data.streams;
        if (!Array.isArray(streams)) return [];
        var out = [], seen = {};
        streams.forEach(function(item) {
          var url = item && item.url;
          if (!url || seen[url] || url.indexOf("http") !== 0) return;
          seen[url] = true;
          var quality = parseQuality(item.title || item.name || "");
          var hdrs = Object.assign({}, HEADERS);
          var proxyHint = { notWebReady: true, proxyHeaders: { request: hdrs } };
          var cardTitle = richCardTitle(PROVIDER_NAME, quality, "MKV", "Dinamik Resolver", media, []);
          out.push({
            name: "\u{1F7E2} " + PROVIDER_NAME + " | " + quality + " | \u{1F310} MKV",
            title: cardTitle,
            description: cardTitle,
            size: cardTitle,
            url,
            quality,
            type: "direct",
            isDirectMp4: true,
            containerTag: "MKV",
            provider: PROVIDER_NAME,
            language: "en",
            headers: hdrs,
            behaviorHints: proxyHint,
            subtitles: []
          });
        });
        A111477_CACHE[cacheKey] = { expire: Date.now() + 3e4, streams: out };
        return out;
      });
    }).catch(function() {
      return [];
    });
  });
}
module.exports = { getStreams };
