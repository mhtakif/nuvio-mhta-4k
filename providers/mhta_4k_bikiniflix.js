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
var cheerio = require("cheerio");
var ACTIVE_SOURCES = [
  {
    "id": "bikiniflix:bikiniflix.xyz",
    "name": "Bikiniflix",
    "family": "learned-rule",
    "baseUrl": "https://bikiniflix.xyz/",
    "autoPlayerKind": "kural:EMBED_HOST",
    "autoPlayerTemplate": "https://bikiniflix.xyz/",
    "ruleMode": "EMBED_HOST",
    "ruleTemplate": "https://bikiniflix.xyz/",
    "rulePlayerKind": "bikiniflix",
    "ruleReferer": "https://bikiniflix.xyz/",
    "ruleOrigin": "https://bikiniflix.xyz",
    "defaultEnabled": true,
    "nuvioScore": -1,
    "calibrationSummary": "",
    "speedMBps": 0.5,
    "latencyMs": 761
  }
];
var MIN_HEIGHT = 1440;
var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var PUBLIC_TMDB_FALLBACK = "439c478a771f35c05022f9feabcca01c";
function getTmdbKey() {
  if (typeof TMDB_API_KEY === "string" && TMDB_API_KEY.length > 10) return TMDB_API_KEY;
  return PUBLIC_TMDB_FALLBACK;
}
function normalizeTitle(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").trim();
}
function urlWithParams(u) {
  var base = String(u.href || "").split("#")[0].split("?")[0];
  var qs = u && u.searchParams ? u.searchParams.toString() : "";
  var h = u && u.hash ? u.hash : "";
  return base + (qs ? "?" + qs : "") + h;
}
function withTimeout(promise, ms, label) {
  return promise;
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
function fetchWithTimeout(url, options, ms) {
  return __async(this, null, function* () {
    var opts = Object.assign({}, options || {});
    opts.headers = Object.assign({ "User-Agent": CHROME_UA }, opts.headers || {});
    return withTimeout(fetch(url, opts), ms || 8e3, url);
  });
}
function fetchJson(url, headers) {
  return __async(this, null, function* () {
    try {
      var r = yield fetchWithTimeout(url, { headers: headers || {} }, 12e3);
      if (!r || !r.ok) return null;
      var txt = yield r.text();
      if (!txt) return null;
      try {
        return JSON.parse(txt);
      } catch (e2) {
        return null;
      }
    } catch (e) {
      return null;
    }
  });
}
function fetchText(url, headers) {
  return __async(this, null, function* () {
    try {
      var r = yield fetchWithTimeout(url, { headers: headers || {} }, 12e3);
      if (!r || !r.ok) return null;
      return yield r.text();
    } catch (e) {
      return null;
    }
  });
}
function fetchMediaIdentity(tmdbId, mediaType) {
  return __async(this, null, function* () {
    var apiKey = getTmdbKey();
    var type = mediaType === "movie" ? "movie" : "tv";
    var data = yield fetchJson("https://api.themoviedb.org/3/" + type + "/" + tmdbId + "?api_key=" + apiKey + "&language=en-US&append_to_response=external_ids");
    if (data) {
      var dateStr = data.release_date || data.first_air_date || "";
      var yr = dateStr.length >= 4 ? parseInt(dateStr.slice(0, 4), 10) : null;
      return {
        tmdbId: Number(tmdbId),
        imdbId: data.external_ids && data.external_ids.imdb_id || data.imdb_id || null,
        title: data.title || data.name || "TMDB " + tmdbId,
        year: isNaN(yr) ? null : yr,
        type
      };
    }
    return { tmdbId: Number(tmdbId), imdbId: null, title: "", year: null, type };
  });
}
function parseCodecHdrTags(codecs, vRange) {
  var tags = [];
  var cLow = String(codecs || "").toLowerCase();
  var vr = String(vRange || "").toUpperCase();
  if (cLow.indexOf("dvh1") !== -1 || cLow.indexOf("dvhe") !== -1) {
    tags.push("DV");
    tags.push("HEVC");
    tags.push("10bit");
  } else {
    if (vr.indexOf("PQ") !== -1) tags.push("HDR10");
    else if (vr.indexOf("HLG") !== -1) tags.push("HLG");
    if (cLow.indexOf("hev1") !== -1 || cLow.indexOf("hvc1") !== -1) {
      tags.push("HEVC");
      if (cLow.indexOf(".2.") !== -1 || cLow.indexOf("main10") !== -1) tags.push("10bit");
    } else if (cLow.indexOf("av01") !== -1) {
      tags.push("AV1");
    } else if (cLow.indexOf("avc1") !== -1) {
      tags.push("H264");
    }
  }
  return tags;
}
function formatStreamTitle(provider, qTag, resLabel, bw, codecs, vRange, lang, extraTag, media, candidate) {
  var mediaTitle = media && media.title ? media.title : "";
  var mediaYear = media && media.year ? media.year : null;
  var ch = parseCodecHdrTags(codecs, vRange);
  var audio = /mkv|mp4|gömülü/i.test(extraTag || "") ? "G\xF6m\xFCl\xFC Ses" : /hls/i.test(extraTag || "") ? "HLS" : "Ses";
  var tech = [resLabel || qTag || "4K"].concat(ch);
  if (bw > 0) tech.push((bw / 1e6).toFixed(1) + " Mbps");
  var lines = [
    (provider || "MHTA") + " | " + (qTag || "4K") + " | " + (extraTag || "Ak\u0131\u015F"),
    mediaTitle ? "\u{1F3AC} " + mediaTitle + (mediaYear ? " \xB7 " + mediaYear : "") : "\u{1F3AC} TMDB " + (media && media.tmdbId || ""),
    "\u{1F39E}\uFE0F " + tech.join(" \xB7 ") + " | \u{1F3A7} " + audio,
    "\u{1F310} " + (provider || "MHTA") + " \xB7 " + String(lang || "en").toUpperCase()
  ];
  if (candidate) {
    var verified = [];
    if (candidate.sourceName) verified.push("\u{1F6F0}\uFE0F " + candidate.sourceName);
    if (candidate.sourceTitle && candidate.sourceTitle !== candidate.sourceName) verified.push("\u2139\uFE0F " + candidate.sourceTitle);
    if (candidate.fileLabel) verified.push("\u{1F4C4} " + candidate.fileLabel);
    if (candidate.subtitles && candidate.subtitles.length) verified.push("\u{1F4AC} Altyaz\u0131 " + candidate.subtitles.length);
    if (candidate.durationMinutes) verified.push("\u23F1 " + Math.round(candidate.durationMinutes) + " dk");
    if (verified.length) lines.push(verified.join(" \xB7 "));
  }
  return lines.join("\n");
}
function parseDeclaredHeight(q) {
  var s = String(q || "").toLowerCase();
  if (/4k|2160|uhd/.test(s)) return 2160;
  if (/2k|qhd/.test(s)) return 1440;
  var m = s.match(/(\d{3,4})p?/);
  return m ? parseInt(m[1], 10) : 0;
}
function qualityBadge(w, h) {
  if (h >= 2160 || w >= 3840) return "4K";
  if (h >= 1900) return h + "p";
  if (h >= 1440 || w >= 2500) return "2K";
  return h > 0 ? h + "p" : "HD";
}
function verifyAndKeep4k(candidate, isMovie, media) {
  return __async(this, null, function* () {
    if (!candidate || !candidate.url) return null;
    var declH = parseDeclaredHeight(candidate.declaredQuality);
    if (declH > 0 && declH <= 1080 && !/master|auto/i.test(candidate.declaredQuality || "")) {
      return null;
    }
    var hdrs = Object.assign({ "User-Agent": CHROME_UA }, candidate.headers || {});
    var isMp4Like = /\.(mp4|mkv|webm)(\?|$)/i.test(candidate.url) || candidate.isDirectMp4;
    if (isMp4Like) {
      if (declH < MIN_HEIGHT) return null;
      var qTag = qualityBadge(candidate.knownW || 0, declH);
      var rLbl = candidate.knownW && candidate.knownH ? candidate.knownW + "x" + candidate.knownH : declH + "p";
      var cTag = candidate.containerTag || "MKV/MP4";
      var richDirectTitle = formatStreamTitle(candidate.provider, qTag, rLbl, candidate.knownBw || 0, candidate.knownCodec || "", candidate.knownHdr || "", candidate.language, cTag + " \xB7 G\xF6m\xFCl\xFC Ses", media, candidate);
      return {
        name: "\u{1F7E2} " + (candidate.provider || "MHTA") + " | " + qTag + " | \u{1F310} " + cTag,
        title: richDirectTitle,
        description: richDirectTitle,
        size: richDirectTitle,
        url: candidate.url,
        quality: qTag,
        type: "direct",
        provider: candidate.provider,
        language: candidate.language || "en",
        headers: hdrs,
        behaviorHints: { notWebReady: true, proxyHeaders: { request: hdrs } },
        subtitles: candidate.subtitles || [],
        _rank: 25e3 + declH
      };
    }
    if (candidate.skipMasterFetch && declH >= MIN_HEIGHT) {
      var qTagFast = qualityBadge(candidate.knownW || 0, declH);
      var rLblFast = candidate.knownW && candidate.knownH ? candidate.knownW + "x" + candidate.knownH : declH + "p";
      var richFastTitle = formatStreamTitle(candidate.provider, qTagFast, rLblFast, candidate.knownBw || 0, candidate.knownCodec || "", candidate.knownHdr || "", candidate.language, "HLS", media, candidate);
      return {
        name: "\u{1F7E2} " + (candidate.provider || "MHTA") + " | " + qTagFast + " | \u{1F310} HLS",
        title: richFastTitle,
        description: richFastTitle,
        size: richFastTitle,
        url: candidate.url,
        quality: qTagFast,
        type: "hls",
        isM3u8: true,
        provider: candidate.provider,
        language: candidate.language || "en",
        headers: hdrs,
        behaviorHints: { notWebReady: true, proxyHeaders: { request: hdrs } },
        subtitles: candidate.subtitles || [],
        _rank: 15e3 + declH
      };
    }
    try {
      var activeUrl = candidate.url;
      var activeHdrs = hdrs;
      var res = null, text = null;
      try {
        res = yield fetchWithTimeout(activeUrl, { headers: activeHdrs }, 6e3);
        if (res && res.ok) text = yield res.text();
      } catch (e1) {
      }
      if ((!res || !res.ok || !text || text.trim().indexOf("#EXTM3U") !== 0) && candidate.fallbackUrl) {
        activeUrl = candidate.fallbackUrl;
        activeHdrs = { "User-Agent": CHROME_UA };
        res = yield fetchWithTimeout(activeUrl, { headers: activeHdrs }, 6e3);
        text = res && res.ok ? yield res.text() : null;
      }
      if (!res || !res.ok || !text || text.trim().indexOf("#EXTM3U") !== 0) return null;
      var masterUrl = res.url && res.url.indexOf("http") === 0 ? res.url : activeUrl;
      var hasExternalAudio = /#EXT-X-MEDIA:[^\n]*TYPE=AUDIO/i.test(text);
      var lines = text.replace(/\r/g, "").split("\n");
      var isMaster = false;
      var bestUrl = null, bestW = 0, bestH = 0, bestBw = -1, bestCodecs = "", bestVr = "";
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line.indexOf("#EXT-X-STREAM-INF:") === 0) {
          isMaster = true;
          var rm = line.match(/RESOLUTION=(\d+)x(\d+)/);
          var bm = line.match(/BANDWIDTH=(\d+)/);
          var cm = line.match(/CODECS="([^"]+)"/);
          var vm = line.match(/VIDEO-RANGE=([A-Z0-9+_-]+)/i);
          var w = rm ? parseInt(rm[1], 10) : 0;
          var h = rm ? parseInt(rm[2], 10) : 0;
          var bw = bm ? parseInt(bm[1], 10) : 0;
          var passes = MIN_HEIGHT >= 2160 ? h >= 2160 || w >= 3840 : h > 1080 || w > 1920;
          if (passes) {
            for (var j = i + 1; j < lines.length; j++) {
              var next = lines[j].trim();
              if (!next || next.charAt(0) === "#") continue;
              if (h > bestH || h === bestH && bw > bestBw) {
                bestW = w;
                bestH = h;
                bestBw = bw;
                bestCodecs = cm ? cm[1] : "";
                bestVr = vm ? vm[1] : "";
                bestUrl = new URL(next, masterUrl).href;
              }
              break;
            }
          }
        }
      }
      if (isMaster) {
        if (!bestUrl) return null;
        var qTag2 = qualityBadge(bestW, bestH);
        var resLabel = bestW > 0 && bestH > 0 ? bestW + "x" + bestH : qTag2;
        var finalPlayUrl = hasExternalAudio ? masterUrl : bestUrl;
        var richHlsTitle = formatStreamTitle(candidate.provider, qTag2, resLabel, bestBw, bestCodecs, bestVr, candidate.language, hasExternalAudio ? "HLS \xB7 Ayr\u0131 Ses" : "HLS \xB7 G\xF6m\xFCl\xFC Ses", media, candidate);
        return {
          name: "\u{1F7E2} " + (candidate.provider || "MHTA") + " | " + qTag2 + " | \u{1F310} HLS",
          title: richHlsTitle,
          description: richHlsTitle,
          size: richHlsTitle,
          url: finalPlayUrl,
          quality: qTag2,
          type: "hls",
          isM3u8: true,
          provider: candidate.provider,
          language: candidate.language || "en",
          headers: activeHdrs,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: activeHdrs } },
          subtitles: candidate.subtitles || [],
          _rank: (hasExternalAudio ? 1e4 : 16e3) + bestH + Math.min(500, Math.round(bestBw / 1e5))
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
        var qTag3 = qualityBadge(0, declH);
        var richSingleHlsTitle = formatStreamTitle(candidate.provider, qTag3, declH + "p", 0, "", "", candidate.language, "HLS", media, candidate);
        return {
          name: "\u{1F7E2} " + (candidate.provider || "MHTA") + " | " + qTag3 + " | \u{1F310} HLS",
          title: richSingleHlsTitle,
          description: richSingleHlsTitle,
          size: richSingleHlsTitle,
          url: activeUrl,
          quality: qTag3,
          type: "hls",
          isM3u8: true,
          provider: candidate.provider,
          language: candidate.language || "en",
          headers: activeHdrs,
          behaviorHints: { notWebReady: true, proxyHeaders: { request: activeHdrs } },
          subtitles: candidate.subtitles || [],
          _rank: 12e3 + declH
        };
      }
      return null;
    } catch (e) {
      return null;
    }
  });
}
function runBikiniflix(src, media, season, episode) {
  return __async(this, null, function* () {
    var out = [];
    var baseOrigin = "https://bikiniflix.xyz";
    try {
      baseOrigin = new URL(src.baseUrl || "https://bikiniflix.xyz/").origin;
    } catch (e) {
    }
    var referer = baseOrigin + "/";
    var mediaRoot = src.cachedApiUrl && src.cachedApiUrl.indexOf("http") === 0 ? src.cachedApiUrl.replace(/\/+$/, "") : "https://media.bikiniflix.xyz";
    var mp = media.type === "movie" ? "/source1/movie/" + media.tmdbId : "/source1/tv/" + media.tmdbId + "/" + (season || 1) + "/" + (episode || 1);
    var qs = "?format=png&title=" + encodeURIComponent(media.title || "TMDB " + media.tmdbId);
    if (media.year) qs += "&year=" + encodeURIComponent(String(media.year));
    if (media.imdbId) qs += "&imdb=" + encodeURIComponent(String(media.imdbId));
    var hdrs = { Referer: referer, Origin: baseOrigin };
    var p = yield fetchJson(mediaRoot + mp + qs, hdrs);
    if (!p || !p.url) return out;
    if (p.encoded && String(p.encoded).toLowerCase() !== "none") return out;
    var fullUrl = new URL(p.url, mediaRoot + "/").href;
    var subs = [];
    if (Array.isArray(p.captions)) {
      p.captions.forEach(function(c) {
        if (c && c.url) {
          subs.push({
            url: new URL(c.url, mediaRoot + "/").href,
            lang: c.language || "en",
            label: c.label || c.language || "Subtitle"
          });
        }
      });
    }
    out.push({
      url: fullUrl,
      declaredQuality: typeof p.quality === "string" && /\d/.test(p.quality) ? p.quality : "master",
      provider: src.name,
      headers: hdrs,
      subtitles: subs
    });
    return out;
  });
}
function runLearnedRule(src, media, season, episode) {
  return __async(this, null, function* () {
    var mode = src.ruleMode || "EMBED_HOST";
    var kind = src.rulePlayerKind || "";
    var tpl = String(src.ruleTemplate || "").trim();
    if (tpl.indexOf("/") === 0 && src.baseUrl) tpl = new URL(tpl, src.baseUrl).href;
    var type = media.type === "movie" ? "movie" : "tv";
    var sn = season || 1, ep = episode || 1;
    var resolved = tpl.replace(/\{type\}/g, type).replace(/\{tmdbId\}/g, String(media.tmdbId)).replace(/\{imdbId\}/g, encodeURIComponent(media.imdbId || "")).replace(/\{title\}/g, encodeURIComponent(media.title || "TMDB " + media.tmdbId)).replace(/\{year\}/g, media.year ? String(media.year) : "").replace(/\{season\}/g, String(sn)).replace(/\{episode\}/g, String(ep));
    var suffix = type === "movie" ? String(media.tmdbId) : media.tmdbId + "/" + sn + "/" + ep;
    if ((mode === "EMBED_HOST" || mode === "MIRROR_OVERRIDE") && kind) {
      var pUrl = resolved || tpl.replace(/\/+$/, "") + "/" + type + "/" + suffix;
      if (kind === "videasy" && typeof runVideasy === "function") return runVideasy(src, media, sn, ep);
      if (kind === "cinezo" && typeof runCinezo === "function") return runCinezo(src, Object.assign({}, media, { season: sn, episode: ep }), resolved || tpl.replace(/\/+$/, "") + "/embed/" + type + "/" + suffix);
      if (kind === "vidbolt" && typeof runVidBolt === "function") return runVidBolt(src, pUrl);
      if (kind === "vidlove" && typeof runVidlove === "function") return runVidlove(src, media, pUrl, sn, ep);
      if (kind === "cinepro" && typeof runCinePro === "function") return runCinePro(src, media, pUrl, sn, ep);
      if (kind === "xpass" && typeof runXpass === "function") return runXpass(src, resolved || tpl.replace(/\/+$/, "") + "/e/" + type + "/" + suffix);
      if (kind === "vidspark" && typeof runVidSparkPlayer === "function") return runVidSparkPlayer(src, pUrl);
      if (kind === "cinrift" && typeof runCinrift === "function") return runCinrift(src, media, sn, ep);
      if (kind === "cinevu" && typeof runCineVu === "function") return runCineVu(src, media, sn, ep);
      if (kind === "bikiniflix" && typeof runBikiniflix === "function") return runBikiniflix(src, media, sn, ep);
      if (kind === "flyflix" && typeof runFlyflix === "function") return runFlyflix(src, media, sn, ep);
      if ((kind === "arrowtv" || kind === "sixty-seven-movies") && typeof runArrowTvOr67Movies === "function") return runArrowTvOr67Movies(src, media, sn, ep);
      if ((kind === "movienerds" || kind === "cineruv") && typeof runMovieNerds === "function") return runMovieNerds(src, media, sn, ep);
      if (kind === "cinefork" && typeof runCinefork === "function") return runCinefork(src, media, sn, ep);
      if (kind === "cinemaos" && typeof runCinemaOs === "function") return runCinemaOs(src, media, sn, ep);
      if (kind === "movy" && typeof runMovy === "function") return runMovy(src, media, sn, ep);
      if (kind === "bingebang" && typeof runBingeBang === "function") return runBingeBang(src, media, sn, ep);
      if (kind === "greybox" && typeof runGreyBox === "function") return runGreyBox(src, media, sn, ep);
      if (kind === "anicine" && typeof runAniCine === "function") return runAniCine(src, media, sn, ep);
      if (kind === "atlantic" && typeof runAtlantic === "function") return runAtlantic(src, media, sn, ep);
    }
    if (!resolved) return [];
    var hdrs = Object.assign({}, src.ruleExtraHeaders || {});
    if (src.ruleReferer) hdrs.Referer = src.ruleReferer;
    if (src.ruleOrigin) hdrs.Origin = src.ruleOrigin;
    var txt = yield fetchText(resolved, hdrs);
    if (!txt) return [];
    if (/"encoded" *: *"png-xor/i.test(txt)) return [];
    var out = [], seen = {};
    var re = /(https?:\\?\/\\?\/[^\s"'<>]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/ig;
    var m;
    var streamHdrs = { Referer: src.ruleReferer || resolved };
    if (src.ruleOrigin) streamHdrs.Origin = src.ruleOrigin;
    while ((m = re.exec(txt)) !== null && out.length < 6) {
      var u = m[1].replace(/\\\//g, "/");
      if (!seen[u]) {
        seen[u] = true;
        out.push({ url: u, declaredQuality: /(?:4k|2160)/i.test(u) ? "4K" : "master", provider: src.name, headers: streamHdrs });
      }
    }
    if (out.length === 0) {
      var relRe = /"(?:url|hls|stream|file|playlist)"\s*:\s*"(\/[^"'\s<>]+?(?:\.(?:m3u8|mp4|mkv)|\/asset\/)[^"'\s<>]*)"/ig;
      var rm;
      while ((rm = relRe.exec(txt)) !== null && out.length < 4) {
        var absU = new URL(rm[1], resolved).href;
        if (!seen[absU]) {
          seen[absU] = true;
          out.push({ url: absU, declaredQuality: "master", provider: src.name, headers: streamHdrs });
        }
      }
    }
    return out;
  });
}
function runSource(src, media, season, episode) {
  return __async(this, null, function* () {
    switch (src.family) {
      case "bikiniflix":
        return runBikiniflix(src, media, season, episode);
      case "learned-rule":
        return runLearnedRule(src, media, season, episode);
      default:
        return [];
    }
  });
}
function needsTmdbLookup(sources) {
  return true;
}
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    if (!ACTIVE_SOURCES || ACTIVE_SOURCES.length === 0) return [];
    var type = mediaType === "movie" ? "movie" : "tv";
    var media = needsTmdbLookup(ACTIVE_SOURCES) ? yield fetchMediaIdentity(tmdbId, type) : { tmdbId: Number(tmdbId), imdbId: null, title: "", year: null, type };
    var isMovie = media.type === "movie";
    var candidateLists = yield allSettled(ACTIVE_SOURCES.map(function(src) {
      return withTimeout(runSource(src, media, season, episode), 9e3, src.name);
    }));
    var allCandidates = [];
    candidateLists.forEach(function(r) {
      if (r.status === "fulfilled" && Array.isArray(r.value)) {
        for (var i = 0; i < r.value.length; i++) allCandidates.push(r.value[i]);
      }
    });
    var verified = yield allSettled(allCandidates.slice(0, 16).map(function(c) {
      return withTimeout(verifyAndKeep4k(c, isMovie, media), 6500, c.provider);
    }));
    var seen = {};
    var finalStreams = [];
    verified.forEach(function(v) {
      if (v.status === "fulfilled" && v.value && v.value.url && !seen[v.value.url]) {
        seen[v.value.url] = true;
        finalStreams.push(v.value);
      }
    });
    finalStreams.sort(function(a, b) {
      return (b._rank || 0) - (a._rank || 0);
    });
    finalStreams.forEach(function(st) {
      delete st._rank;
    });
    return finalStreams;
  });
}
module.exports = { getStreams };
