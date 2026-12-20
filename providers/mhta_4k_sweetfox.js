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
    "id": "sweetfox:sweetfox.st",
    "name": "SweetFox",
    "family": "sixty-seven-movies",
    "baseUrl": "https://111flix.net/",
    "autoPlayerKind": null,
    "autoPlayerTemplate": null,
    "defaultEnabled": true,
    "nuvioScore": -1,
    "calibrationSummary": "",
    "speedMBps": 2.7,
    "latencyMs": 986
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
function runCinezo(src, media, playerUrl) {
  return __async(this, null, function* () {
    var out = [];
    var html = yield fetchText(playerUrl);
    if (!html) return out;
    var $ = cheerio.load(html);
    var scripts = [];
    $('script[type="module"][src]').each(function() {
      var u = $(this).attr("src");
      if (u) scripts.push(u);
    });
    var mediaPath = media.type === "movie" ? "movie/" + media.tmdbId : "tv/" + media.tmdbId + "/" + (media.season || 1) + "/" + (media.episode || 1);
    var refRoot = new URL(playerUrl).origin + "/";
    for (var i = 0; i < scripts.length; i++) {
      var js = yield fetchText(new URL(scripts[i], playerUrl).href, { Referer: playerUrl });
      if (!js) continue;
      var em = js.match(/`(https:\/\/[^`\/]+)\/movie\/\$\{[\w$]+\}\.json`/);
      if (!em || js.indexOf('label:"Jennifer') === -1) continue;
      var p = yield fetchJson(em[1] + "/" + mediaPath + ".json", { Referer: playerUrl });
      if (!p || !p.stream) return out;
      var val = (p.direct_playable ? p.stream.original : null) || p.stream.hls || p.stream.remux || p.stream.original;
      if (val) {
        out.push({
          url: val,
          isDirectMp4: Boolean(p.direct_playable),
          declaredQuality: p.quality && p.quality.resolution ? p.quality.resolution : null,
          provider: src.name,
          headers: { Referer: refRoot }
        });
      }
      return out;
    }
    return out;
  });
}
function runVidlove(src, media, playerUrl, season, episode) {
  return __async(this, null, function* () {
    var out = [];
    var html = yield fetchText(playerUrl);
    if (!html) return out;
    var am = html.match(/\bvar\s+API\s*=\s*['"](https:\/\/[^'"]+)['"]/);
    if (!am) return out;
    var api = am[1];
    var provs = [];
    var pmRe = /window\.__preResolve\d*\s*=\s*preFor\(['"]([^'"]+)['"]\)/g;
    var pm;
    while ((pm = pmRe.exec(html)) !== null) {
      if (provs.indexOf(pm[1]) === -1) provs.push(pm[1]);
    }
    var refRoot = new URL(playerUrl).origin + "/";
    yield allSettled(provs.map(function(prov) {
      return __async(this, null, function* () {
        var ep = new URL(media.type === "movie" ? "/movie" : "/tv", api);
        ep.searchParams.set("id", String(media.tmdbId));
        ep.searchParams.set("mode", "json");
        ep.searchParams.set("sources", prov);
        if (media.type === "tv") {
          ep.searchParams.set("season", String(season || 1));
          ep.searchParams.set("episode", String(episode || 1));
        }
        var p = yield fetchJson(urlWithParams(ep), { Referer: playerUrl });
        if (!p || !p.source) return;
        var hdrs = Object.assign({}, p.source.headers || {});
        if (!hdrs.referer && !hdrs.Referer) hdrs.Referer = refRoot;
        if (p.source.url) out.push({ url: p.source.url, provider: src.name, headers: hdrs });
        (p.source.qualities || []).forEach(function(q) {
          if (q.url) out.push({ url: q.url, declaredQuality: q.quality, provider: src.name, headers: hdrs });
        });
      });
    }));
    return out;
  });
}
function runVidBolt(src, playerUrl) {
  return __async(this, null, function* () {
    var out = [];
    var html = yield fetchText(playerUrl);
    if (!html) return out;
    var cfgM = html.match(/window\.__VB__=(\{[^\n]+?\});var q="([^"]+)"/);
    var epM = html.match(/window\.__vbStream=fetch\('([^']+)'\+q\)/);
    if (!cfgM || !epM) return out;
    var cfg = JSON.parse(cfgM[1]);
    var epBase = new URL(epM[1] + cfgM[2], playerUrl);
    var servers = (cfg.servers || []).map(function(s) {
      return s.id;
    }).filter(Boolean);
    var refRoot = new URL(playerUrl).origin + "/";
    yield allSettled(servers.map(function(sid) {
      return __async(this, null, function* () {
        var u = new URL(epBase.href);
        u.searchParams.set("only", sid);
        var uHref = urlWithParams(u);
        var p = yield fetchJson(uHref, { Referer: playerUrl });
        if (!p || !p.stream || !Array.isArray(p.stream.sources)) return;
        p.stream.sources.forEach(function(s) {
          if (s.url) out.push({ url: new URL(s.url, uHref).href, declaredQuality: s.quality, language: s.language, provider: src.name, headers: { Referer: refRoot } });
        });
      });
    }));
    return out;
  });
}
function pushCinezoPayload(out, p, providerName, refRoot) {
  if (!p || !p.stream) return;
  var qRes = p.quality && p.quality.resolution ? String(p.quality.resolution) : "";
  var rm = qRes.match(/(\d+)x(\d+)/);
  var kw = rm ? parseInt(rm[1], 10) : 0;
  var kh = rm ? parseInt(rm[2], 10) : parseDeclaredHeight(qRes);
  var declQ = kw >= 3840 || kh >= 2160 ? "4K" : qRes || null;
  var kbw = p.quality && p.quality.total_bitrate_kbps ? p.quality.total_bitrate_kbps * 1e3 : 0;
  var kcodec = p.quality && p.quality.video_codec ? String(p.quality.video_codec) : "";
  var khdr = p.quality && p.quality.hdr ? String(p.quality.hdr) : "";
  var directUrl = p.stream.remux || (p.direct_playable ? p.stream.original : null);
  if (directUrl && directUrl.indexOf(".m3u8") === -1) {
    out.push({
      url: directUrl,
      isDirectMp4: true,
      containerTag: p.container ? String(p.container).toUpperCase() : "MKV",
      knownW: kw,
      knownH: kh,
      knownBw: kbw,
      knownCodec: kcodec,
      knownHdr: khdr,
      declaredQuality: declQ,
      provider: providerName,
      headers: { Referer: refRoot }
    });
  }
  var hlsUrl = p.stream.hls || (!p.direct_playable ? p.stream.original : null);
  if (hlsUrl && hlsUrl !== directUrl) {
    out.push({
      url: hlsUrl,
      skipMasterFetch: Boolean(kw >= 3840 || kh >= MIN_HEIGHT),
      knownW: kw,
      knownH: kh,
      knownBw: kbw,
      knownCodec: kcodec,
      knownHdr: khdr,
      declaredQuality: declQ,
      provider: providerName,
      headers: { Referer: refRoot }
    });
  }
}
function dispatchHostPlayer(kind, src, media, playerUrl, season, episode) {
  return __async(this, null, function* () {
    var m = Object.assign({}, media, { season, episode });
    if (kind === "cinezo" && typeof runCinezo === "function") return runCinezo(src, m, playerUrl);
    if (kind === "vidlove" && typeof runVidlove === "function") return runVidlove(src, m, playerUrl, season, episode);
    if (kind === "vidbolt" && typeof runVidBolt === "function") return runVidBolt(src, playerUrl);
    return [];
  });
}
function runArrowTvOr67Movies(src, media, season, episode) {
  return __async(this, null, function* () {
    if (src.cachedApiUrl) {
      var mpFast = media.type === "movie" ? "movie/" + media.tmdbId : "tv/" + media.tmdbId + "/" + (season || 1) + "/" + (episode || 1);
      var refFast = src.cachedPlayerUrl ? src.cachedPlayerUrl.replace(/\/+$/, "") + "/" : src.baseUrl;
      var pFast = yield fetchJson(src.cachedApiUrl.replace(/\/+$/, "") + "/" + mpFast + ".json", { Referer: refFast });
      var fastOut = [];
      pushCinezoPayload(fastOut, pFast, src.name, refFast);
      if (fastOut.length > 0) return fastOut;
    }
    if (typeof cheerio === "undefined") return [];
    var watchPath = src.family === "sixty-seven-movies" ? "/watch/" + (media.type === "movie" ? "movie/" + media.tmdbId : "tv/" + media.tmdbId + "/" + (season || 1) + "/" + (episode || 1)) : "/watch/" + media.type + "/" + media.tmdbId + (media.type === "tv" ? "?season=" + (season || 1) + "&episode=" + (episode || 1) : "");
    var watchUrl = new URL(watchPath, src.baseUrl).href;
    var html = yield fetchText(watchUrl);
    if (!html) return [];
    var $ = cheerio.load(html);
    var scripts = [];
    $("script[src]").each(function() {
      var u = $(this).attr("src");
      if (u) scripts.push(u);
    });
    scripts.reverse();
    var suffix = media.type === "movie" ? String(media.tmdbId) : media.tmdbId + "/" + (season || 1) + "/" + (episode || 1);
    var players = [];
    for (var i = 0; i < Math.min(10, scripts.length); i++) {
      var js = yield fetchText(new URL(scripts[i], watchUrl).href, { Referer: watchUrl });
      if (!js) continue;
      if (src.family === "sixty-seven-movies") {
        ["vidlove", "cinezo"].forEach(function(k) {
          if (js.indexOf('{key:"' + k + '"') === -1) return;
          var pm = js.match(new RegExp('case"' + k + '":(?:default:)?return"tv"===[^?]+\\?"(https://[^"/]+/(?:embed/)?tv/)"[^;]+?:"(https://[^"/]+/(?:embed/)?movie/)"'));
          if (pm) players.push({ kind: k, url: (media.type === "movie" ? pm[2] : pm[1]) + suffix });
        });
      } else {
        var re1 = new RegExp('\\{key:"(vidlove|cinezo|vidbolt)",label:"[^"]+",url:[^=]+=>`(https://[^`]+/' + media.type + "/)\\$\\{", "g");
        var m1;
        while ((m1 = re1.exec(js)) !== null) players.push({ kind: m1[1], url: m1[2] + suffix });
      }
      if (players.length > 0) break;
    }
    var res = yield allSettled(players.map(function(p) {
      return dispatchHostPlayer(p.kind, src, media, p.url, season, episode);
    }));
    var out = [];
    res.forEach(function(r) {
      if (r.status === "fulfilled" && r.value) out = out.concat(r.value);
    });
    return out;
  });
}
function runSource(src, media, season, episode) {
  return __async(this, null, function* () {
    switch (src.family) {
      case "arrowtv":
      case "sixty-seven-movies":
        return runArrowTvOr67Movies(src, media, season, episode);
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
