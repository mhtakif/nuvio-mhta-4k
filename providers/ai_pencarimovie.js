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
var PROVIDER_NAME = "PencariMovie";
var SITE_BASE_URL = "https://stream1.pencarimovie.com/eyJ2IjoxLCJjIjoxLCJoIjpbInBtX3NlYXJjaF9maWxlcyIsInBtX3NlYXJjaF9tb3ZpZSIsInBtX3NlYXJjaF9zZXJpZXMiLCJwbV9zZXJpZXNfdG9wIiwicG1fc2VyaWVzX3llYXIiLCJ0b3AiLCJ5ZWFyIl0sInMiOnsicmVzb2x1dGlvbnMiOnsidW5rbm93biI6ZmFsc2UsIjcyMHAiOmZhbHNlLCJzZCI6ZmFsc2UsIjEwODBwIjpmYWxzZX19fQ/";
var MIN_HEIGHT = 2160;
var NEEDS_TMDB = true;
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var PUBLIC_TMDB_FALLBACK = "439c478a771f35c05022f9feabcca01c";
function getTmdbKey() {
  if (typeof TMDB_API_KEY === "string" && TMDB_API_KEY.length > 10) return TMDB_API_KEY;
  return PUBLIC_TMDB_FALLBACK;
}
function urlWithParams(u) {
  var base = String(u.href || "").split("#")[0].split("?")[0];
  var qs = u && u.searchParams ? u.searchParams.toString() : "";
  var h = u && u.hash ? u.hash : "";
  return base + (qs ? "?" + qs : "") + h;
}
function allSettled(promises) {
  return Promise.all((promises || []).map(function(p) {
    return Promise.resolve(p).then(
      function(v) {
        return { status: "fulfilled", value: v };
      },
      function(e) {
        return { status: "rejected", reason: e };
      }
    );
  }));
}
function fetchJson(url, headers) {
  return __async(this, null, function* () {
    try {
      var r = yield fetch(url, { headers: Object.assign({ "User-Agent": CHROME_UA }, headers || {}) });
      if (!r || !r.ok) return null;
      return yield r.json();
    } catch (e) {
      return null;
    }
  });
}
function fetchText(url, headers) {
  return __async(this, null, function* () {
    try {
      var r = yield fetch(url, { headers: Object.assign({ "User-Agent": CHROME_UA }, headers || {}) });
      if (!r || !r.ok) return null;
      return yield r.text();
    } catch (e) {
      return null;
    }
  });
}
function fetchMediaIdentity(tmdbId, mediaType) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "tv";
    var data = yield fetchJson("https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=" + getTmdbKey() + "&language=en-US&append_to_response=external_ids");
    if (data) {
      var ds = data.release_date || data.first_air_date || "";
      var yr = ds.length >= 4 ? parseInt(ds.slice(0, 4), 10) : null;
      return { tmdbId: Number(tmdbId), imdbId: data.external_ids && data.external_ids.imdb_id || data.imdb_id || null, title: data.title || data.name || "", year: isNaN(yr) ? null : yr, type };
    }
    return { tmdbId: Number(tmdbId), imdbId: null, title: "", year: null, type };
  });
}
function parseDeclaredHeight(q) {
  var s = String(q || "").toLowerCase();
  if (/4k|2160|uhd/.test(s)) return 2160;
  if (/2k|qhd/.test(s)) return 1440;
  var rm = s.match(/(\d{3,4})x(\d{3,4})/);
  if (rm) return Math.max(parseInt(rm[2], 10), parseInt(rm[1], 10) >= 3840 ? 2160 : 0);
  var m = s.match(/(\d{3,4})p?/);
  return m ? parseInt(m[1], 10) : 0;
}
function qualityBadge(w, h) {
  if (h >= 2160 || w >= 3840) return "4K";
  if (h >= 1900) return h + "p";
  if (h >= 1440 || w >= 2500) return "2K";
  return h > 0 ? h + "p" : "HD";
}
function verifyAndFormat(candidate, isMovie, media) {
  return __async(this, null, function* () {
    if (!candidate || !candidate.url) return null;
    var hdrs = Object.assign({ "User-Agent": CHROME_UA }, candidate.headers || {});
    var declH = parseDeclaredHeight(candidate.declaredQuality);
    if (declH > 0 && declH <= 1080 && !/master|auto/i.test(candidate.declaredQuality || "")) {
      return null;
    }
    var isDirect = /\.(mp4|mkv|webm)(\?|$)/i.test(candidate.url) || candidate.isDirectMp4;
    if (isDirect) {
      if (declH > 0 && declH < MIN_HEIGHT) return null;
      var qTag = qualityBadge(0, declH || 2160);
      var cTag = candidate.containerTag || "MKV";
      var richTitle = formatRichStreamTitle(PROVIDER_NAME, qTag, cTag, "G\xF6m\xFCl\xFC Ses", candidate.language || "EN", media, candidate);
      return {
        name: "\u{1F7E2} " + PROVIDER_NAME + " | " + qTag + " | \u{1F310} " + cTag,
        title: richTitle,
        description: richTitle,
        size: richTitle,
        url: candidate.url,
        quality: qTag,
        type: "direct",
        provider: PROVIDER_NAME,
        language: candidate.language || "en",
        headers: hdrs,
        behaviorHints: { notWebReady: true, proxyHeaders: { request: hdrs } },
        subtitles: candidate.subtitles || [],
        _rank: 25e3 + (declH || 1440)
      };
    }
    try {
      var res = yield fetch(candidate.url, { headers: hdrs });
      if (!res || !res.ok) return null;
      var text = yield res.text();
      if (!text || text.trim().indexOf("#EXTM3U") !== 0) return null;
      var masterUrl = res.url && res.url.indexOf("http") === 0 ? res.url : candidate.url;
      var hasExtAudio = /#EXT-X-MEDIA:[^\n]*TYPE=AUDIO/i.test(text);
      var lines = text.replace(/\r/g, "").split("\n");
      var isMaster = false, bestUrl = null, bestW = 0, bestH = 0, bestBw = -1;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line.indexOf("#EXT-X-STREAM-INF:") === 0) {
          isMaster = true;
          var rm = line.match(/RESOLUTION=(\d+)x(\d+)/);
          var bm = line.match(/BANDWIDTH=(\d+)/);
          var w = rm ? parseInt(rm[1], 10) : 0;
          var h = rm ? parseInt(rm[2], 10) : 0;
          var bw = bm ? parseInt(bm[1], 10) : 0;
          var ok = MIN_HEIGHT >= 2160 ? h >= 2160 || w >= 3840 : h > 1080 || w > 1920;
          if (ok) {
            for (var j = i + 1; j < lines.length; j++) {
              var nxt = lines[j].trim();
              if (!nxt || nxt.charAt(0) === "#") continue;
              if (h > bestH || h === bestH && bw > bestBw) {
                bestW = w;
                bestH = h;
                bestBw = bw;
                bestUrl = new URL(nxt, masterUrl).href;
              }
              break;
            }
          }
        }
      }
      if (isMaster) {
        if (!bestUrl) return null;
        var q2 = qualityBadge(bestW, bestH);
        var richTitle = formatRichStreamTitle(PROVIDER_NAME, q2, bestW + "x" + bestH + " \xB7 HLS", hasExtAudio ? "Ayr\u0131 Ses" : "G\xF6m\xFCl\xFC Ses", candidate.language || "EN", media, candidate);
        return {
          name: "\u{1F7E2} " + PROVIDER_NAME + " | " + q2 + " | \u{1F310} HLS",
          title: richTitle,
          description: richTitle,
          size: richTitle,
          url: hasExtAudio ? masterUrl : bestUrl,
          quality: q2,
          type: "hls",
          isM3u8: true,
          provider: PROVIDER_NAME,
          language: candidate.language || "en",
          headers: hdrs,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: hdrs } },
          subtitles: candidate.subtitles || [],
          _rank: (hasExtAudio ? 1e4 : 16e3) + bestH
        };
      }
      if (declH >= MIN_HEIGHT) {
        if (isMovie) {
          var reD = /#EXTINF:([0-9]+(?:\.[0-9]+)?)/g;
          var md, tot = 0, cnt = 0;
          while ((md = reD.exec(text)) !== null) {
            tot += parseFloat(md[1]);
            cnt++;
          }
          if (cnt > 0 && tot < 1200) return null;
        }
        var q3 = qualityBadge(0, declH);
        var richTitle = formatRichStreamTitle(PROVIDER_NAME, q3, q3 + " \xB7 HLS", "Ses", candidate.language || "EN", media, candidate);
        return {
          name: "\u{1F7E2} " + PROVIDER_NAME + " | " + q3 + " | \u{1F310} HLS",
          title: richTitle,
          description: richTitle,
          size: richTitle,
          url: masterUrl,
          quality: q3,
          type: "hls",
          isM3u8: true,
          provider: PROVIDER_NAME,
          language: candidate.language || "en",
          headers: hdrs,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: hdrs } },
          subtitles: candidate.subtitles || [],
          _rank: 12e3 + declH
        };
      }
    } catch (e) {
    }
    return null;
  });
}
function verifiedCandidateDetails(candidate) {
  var details = [];
  if (candidate && candidate.sourceName) details.push("\u{1F6F0}\uFE0F " + candidate.sourceName);
  if (candidate && candidate.sourceTitle && candidate.sourceTitle !== candidate.sourceName) details.push("\u2139\uFE0F " + candidate.sourceTitle);
  if (candidate && candidate.fileLabel) details.push("\u{1F4C4} " + candidate.fileLabel);
  if (candidate && candidate.containerTag) details.push("\u{1F4E6} " + candidate.containerTag);
  if (candidate && candidate.codecName) details.push("\u{1F3A5} " + candidate.codecName);
  if (candidate && candidate.hdr) details.push("\u2728 " + candidate.hdr);
  if (candidate && candidate.bitDepth) details.push("\u{1F3A8} " + candidate.bitDepth + " bit");
  if (candidate && candidate.bitrateMbps) details.push("\u26A1 " + Number(candidate.bitrateMbps).toFixed(1) + " Mbps");
  if (candidate && candidate.durationMinutes) details.push("\u23F1 " + Math.round(candidate.durationMinutes) + " dk");
  if (candidate && candidate.audioChannels) details.push("\u{1F50A} " + candidate.audioChannels);
  if (candidate && candidate.subtitles && candidate.subtitles.length) details.push("\u{1F4AC} Altyaz\u0131 " + candidate.subtitles.length);
  return details;
}
function formatRichStreamTitle(provider, quality, format, audio, language, media, candidate) {
  var filmLine = media && media.title ? "\u{1F3AC} " + media.title + (media.year ? " \xB7 " + media.year : "") : "\u{1F3AC} TMDB " + (media && media.tmdbId || "");
  var lines = [
    provider + " | " + quality + " | " + format,
    filmLine,
    "\u{1F39E}\uFE0F " + quality + " \xB7 " + format + " | \u{1F3A7} " + audio,
    "\u{1F310} " + provider + " \xB7 " + language
  ];
  var details = verifiedCandidateDetails(candidate);
  if (details.length) lines.push(details.join(" \xB7 "));
  return lines.join("\n");
}
function extractCandidates(media, season, episode) {
  return __async(this, null, function* () {
    var out = [];
    var root = "https://stream1.pencarimovie.com/eyJ2IjoxLCJjIjoxLCJoIjpbInBtX3NlYXJjaF9maWxlcyIsInBtX3NlYXJjaF9tb3ZpZSIsInBtX3NlYXJjaF9zZXJpZXMiLCJwbV9zZXJpZXNfdG9wIiwicG1fc2VyaWVzX3llYXIiLCJ0b3AiLCJ5ZWFyIl0sInMiOnsicmVzb2x1dGlvbnMiOnsidW5rbm93biI6ZmFsc2UsIjcyMHAiOmZhbHNlLCJzZCI6ZmFsc2UsIjEwODBwIjpmYWxzZX19fQ";
    if (!media || !media.imdbId) return out;
    var stremioType = media.type === "movie" ? "movie" : "series";
    if (stremioType === "movie" && false) return out;
    if (stremioType === "series" && false) return out;
    var id = String(media.imdbId);
    if (stremioType === "series") {
      id += ":" + Number(season || 1) + ":" + Number(episode || 1);
    }
    var endpoint = root + "/stream/" + stremioType + "/" + encodeURIComponent(id) + ".json";
    var data = yield fetchJson(endpoint, {
      Accept: "application/json",
      Referer: root + "/"
    });
    if (!data || !Array.isArray(data.streams)) return out;
    var sorted = data.streams.slice();
    sorted.sort(function(a, b) {
      function rank(item) {
        var text2 = String(item && (item.name || "") + " " + (item.title || "") + " " + (item.url || "")).toLowerCase();
        if (/4k|2160/.test(text2)) return 2160;
        if (/1440|2k/.test(text2)) return 1440;
        var m2 = text2.match(/(\d{3,4})p/);
        return m2 ? Number(m2[1]) : 0;
      }
      return rank(b) - rank(a);
    });
    for (var i = 0; i < sorted.length && out.length < 12; i++) {
      var source = sorted[i];
      if (!source || !source.url && !source.infoHash || source.externalUrl || source.ytId) continue;
      var sourceUrl = source.url ? /^https?:/i.test(source.url) ? source.url : new URL(source.url, root + "/").href : "";
      if (!sourceUrl) continue;
      var fileLabel = "";
      try {
        fileLabel = decodeURIComponent(new URL(sourceUrl).pathname.split("/").pop() || "");
      } catch (e) {
      }
      var text = String((source.name || "") + " " + (source.title || "") + " " + sourceUrl);
      var h = /4k|2160/i.test(text) ? 2160 : 0;
      var m = text.match(/(\d{3,4})p/i);
      if (!h && m) h = Number(m[1]);
      if (h > 0 && h <= 1080) continue;
      var proxyHeaders = source.behaviorHints && source.behaviorHints.proxyHeaders ? source.behaviorHints.proxyHeaders.request : null;
      var headers = Object.assign({}, proxyHeaders || {}, source.headers || {});
      var subs = [];
      if (Array.isArray(source.subtitles)) {
        for (var j = 0; j < source.subtitles.length; j++) {
          var sub = source.subtitles[j];
          if (sub && sub.url) {
            subs.push({ url: sub.url, lang: sub.lang || sub.language || "en", label: sub.label || sub.lang || "Subtitle" });
          }
        }
      }
      out.push({
        url: sourceUrl,
        declaredQuality: h >= 2160 ? "4K" : h ? h + "p" : "master",
        sourceName: String(source.name || "Stream"),
        sourceTitle: String(source.title || ""),
        fileLabel,
        containerTag: /\.mkv(?:\?|$)/i.test(sourceUrl) ? "MKV" : /\.mp4(?:\?|$)/i.test(sourceUrl) ? "MP4" : "HLS",
        language: /Dublado|Dual|🇧🇷/.test(String(source.title || "")) ? "pt-BR" : "original",
        provider: PROVIDER_NAME,
        headers,
        subtitles: subs
      });
    }
    return out;
  });
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    var type = mediaType === "movie" ? "movie" : "tv";
    var media = yield fetchMediaIdentity(tmdbId, type);
    var cands = [];
    try {
      cands = yield extractCandidates(media, season || 1, episode || 1);
    } catch (e) {
      return [];
    }
    if (!Array.isArray(cands) || cands.length === 0) return [];
    var isMovie = media.type === "movie";
    var verified = yield allSettled(cands.slice(0, 12).map(function(c) {
      return verifyAndFormat(c, isMovie, media);
    }));
    var seen = {}, out = [];
    verified.forEach(function(v) {
      if (v.status === "fulfilled" && v.value && v.value.url && !seen[v.value.url]) {
        seen[v.value.url] = true;
        out.push(v.value);
      }
    });
    out.sort(function(a, b) {
      return (b._rank || 0) - (a._rank || 0);
    });
    out.forEach(function(st) {
      delete st._rank;
    });
    return out;
  });
}
module.exports = { getStreams };
