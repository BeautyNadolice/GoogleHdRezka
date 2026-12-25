/**
 * HDRezka Tracker — Google Edition
 * Backend for Google Apps Script Web App.
 * No external services, OAuth secrets, or production Drive IDs are embedded.
 */
const APP = Object.freeze({
  VERSION: "0.1.8-dev",
  LIBRARY_FILE: "library.json",
  ROOT_FOLDER_NAME: "HDRezka Tracker Google",
  BACKUP_FOLDER_NAME: "backups",
  LOG_SHEET_NAME: "HDRezka Tracker Logs",
  MAX_ENTRIES: 5000,
  MAX_IMPORT_RECORDS: 5000,
  SOURCE: "HDRezka"
});

// Source-owned fields. Keep this allowlist in sync with the HDRezka metadata parser.
// Legacy fields (date, dubbing, sourceSite) remain for backward compatibility.
const SOURCE_FIELDS = Object.freeze([
  "title", "original", "kind", "season", "episode", "totalEpisodes",
  "rezkaId", "url", "poster", "date", "dubbing", "availableUpdate",
  "rezkaOrder", "source", "sourceSite",

  // Title-page details
  "imdbRating", "imdbUrl", "releaseDate", "releaseYear", "country", "genres",
  "quality", "ageRating", "duration", "description",

  // Release / trailer state (separate from the user's personal watch status)
  "releaseState", "trailerUrl",

  // Translation data. Array items may contain name, language, translatorId,
  // premium, active, popularityRank, popularityCount and popularityThreshold.
  "translators", "translationPopularity",

  // Franchise / related titles. Array items may contain title, year, imdbRating,
  // url, sourceOrder and current.
  "franchiseUrl", "franchiseParts", "seasonNavigation", "selectedEpisode", "episodeSchedule",

  // Provenance for refresh diagnostics; never store cookies or access tokens here.
  "sourceMetadataUpdatedAt", "sourceMetadataVersion"
]);

// User-owned viewing progress is separate from source-owned season/episode
// catalogue values imported from the HDRezka saved-library list.
const USER_FIELDS = Object.freeze([
  "status", "userProgress", "note", "notes", "rating", "userRating", "userNotes",
  "watchedAt", "lastViewedAt", "userStatus", "favorite"
]);


/**
 * Narrow allowlist for metadata-only enrichment of records already in library.
 * Deliberately excludes identity, personal fields, progress, selected dubbing,
 * legacy date semantics, order, and all unknown fields.
 */
const METADATA_ENRICHMENT_FIELDS = Object.freeze([
  "title", "original", "kind", "poster",
  "imdbRating", "imdbUrl", "releaseDate", "releaseYear", "country", "genres",
  "quality", "ageRating", "duration", "description", "releaseState", "trailerUrl",
  "translators", "translationPopularity", "franchiseUrl", "franchiseParts", "seasonNavigation", "selectedEpisode", "episodeSchedule",
  "sourceMetadataUpdatedAt", "sourceMetadataVersion"
]);

/**
 * Normalize a URL conservatively for exact identity matching.
 * Host is case-insensitive; scheme/default port and trailing slash are normalized.
 * Query strings and paths are retained; no mirror-host equivalence is guessed.
 */
function normalizeCanonicalMetadataUrl_(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const input = value.trim();
  const match = input.match(/^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?(?:#.*)?$/i);
  if (!match) return null;

  const protocol = match[1].toLowerCase();
  const authority = match[2];
  // Reject credentials and malformed authorities instead of guessing.
  if (authority.indexOf("@") !== -1 || /\s/.test(authority)) return null;

  let host = authority.toLowerCase();
  let port = "";
  if (host.charAt(0) === "[") {
    const close = host.indexOf("]");
    if (close < 0) return null;
    const suffix = host.slice(close + 1);
    if (suffix && !/^:\d+$/.test(suffix)) return null;
    port = suffix ? suffix.slice(1) : "";
    host = host.slice(0, close + 1);
  } else {
    const colon = host.lastIndexOf(":");
    if (colon >= 0) {
      port = host.slice(colon + 1);
      if (!/^\d+$/.test(port)) return null;
      host = host.slice(0, colon);
    }
    if (!host || !/^[a-z0-9.-]+$/.test(host)) return null;
  }
  if ((protocol === "https" && port === "443") ||
      (protocol === "http" && port === "80")) port = "";
  const path = (match[3] || "").replace(/\/$/, "");
  const query = match[4] || "";
  return protocol + "://" + host + (port ? ":" + port : "") + path + query;
}

/**
 * Parse only metadata fields confirmed in sanitized HDRezka page fixtures.
 * This is a conservative HTML-fragment parser for Apps Script V8 (no DOMParser).
 * It never reads player payloads, scripts, account/session fields or Kinopoisk.
 *
 * options.expectedRezkaId may be supplied by the already matched library record.
 * The parser does not derive record identity from a title or a page URL.
 */
function parseHdrezkaMetadataHtml_(html, options) {
  if (typeof html !== "string" || !html.trim()) {
    throw new Error("HDREZKA_HTML_INVALID: expected non-empty HTML.");
  }
  if (html.length > 2000000) {
    throw new Error("HDREZKA_HTML_TOO_LARGE: page capture exceeds parser limit.");
  }

  const opts = options && typeof options === "object" ? options : {};
  const post = extractFirstHtmlBlock_(html, "main", "b-post") ||
    extractFirstHtmlBlock_(html, "div", "b-post") || html;
  const result = {};
  // Canonical URL lives in the document head, outside the b-post content block.
  const canonical = extractMetaContent_(html, "itemprop", "url") ||
    extractMetaContent_(html, "property", "og:url");
  if (canonical && isApprovedHdrezkaPageUrl_(canonical)) result.url = canonical;

  // Prefer the visible full synopsis. Schema/Open Graph copies may be truncated.
  const visibleDescriptionBlock = extractFirstHtmlBlock_(post, "div", "b-post__description_text");
  const description = (visibleDescriptionBlock ? htmlText_(visibleDescriptionBlock) : "") ||
    extractMetaContent_(post, "itemprop", "description") ||
    extractMetaContent_(post, "property", "og:description");
  if (description) result.description = description;

  const releaseStateBlock = extractFirstHtmlBlock_(post, "div", "b-post__go_status");
  const releaseState = releaseStateBlock ? htmlText_(releaseStateBlock) : "";
  if (releaseState) result.releaseState = releaseState;
  if (opts.expectedRezkaId != null && String(opts.expectedRezkaId).trim()) {
    result.rezkaId = String(opts.expectedRezkaId).trim();
  }

  const titleBlock = extractFirstHtmlBlock_(post, "div", "b-post__title") ||
    extractFirstHtmlBlock_(post, "h1", null, "itemprop", "name");
  const title = titleBlock ? htmlText_(titleBlock) : "";
  if (title) result.title = title;

  const originalBlock = extractFirstHtmlBlock_(post, "div", "b-post__origtitle") ||
    extractFirstHtmlBlock_(post, "div", null, "itemprop", "alternativeHeadline");
  const original = originalBlock ? htmlText_(originalBlock) : "";
  if (original) result.original = original;

  const posterBlock = extractFirstHtmlBlock_(post, "div", "b-sidecover");
  if (posterBlock) {
    const anchor = extractFirstTag_(posterBlock, "a");
    const image = extractFirstTag_(posterBlock, "img");
    const full = anchor ? getHtmlAttribute_(anchor, "href") : "";
    const displayed = image ? getHtmlAttribute_(image, "src") : "";
    const poster = isSafeImageUrl_(full) ? full : (isSafeImageUrl_(displayed) ? displayed : "");
    if (poster) result.poster = poster;
  }

  const imdbBlock = extractFirstHtmlBlock_(post, "span", "b-post__info_rates imdb");
  if (imdbBlock) {
    const scoreBlock = extractFirstHtmlBlock_(imdbBlock, "span", "bold");
    const scoreText = scoreBlock ? htmlText_(scoreBlock).replace(",", ".") : "";
    const score = scoreText ? Number(scoreText) : NaN;
    if (isFinite(score) && score >= 0 && score <= 10) result.imdbRating = score;
  }

  const infoTable = extractFirstHtmlBlock_(post, "table", "b-post__info");
  if (infoTable) {
    const rows = infoTable.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
    rows.forEach(function (row) {
      const labelBlock = extractFirstHtmlBlock_(row, "td", "l");
      const cells = row.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) || [];
      if (!labelBlock || cells.length < 2) return;
      const label = htmlText_(labelBlock).replace(/\s*[:：]\s*$/, "").trim().toLowerCase();
      const valueHtml = cells[1];
      const value = htmlText_(valueHtml);
      if (!value) return;
      if (label === "дата выхода" || label === "дата премьеры") {
        result.releaseDate = value;
        const year = value.match(/(?:^|\s)(19\d{2}|20\d{2}|21\d{2})(?:\s|$)/);
        if (year) result.releaseYear = Number(year[1]);
      } else if (label === "страна") {
        result.country = value.replace(/\s*,\s*/g, ", ");
      } else if (label === "в качестве" || label === "качество") {
        result.quality = value;
      } else if (label === "возраст") {
        result.ageRating = value;
      } else if (label === "жанр" || label === "жанры") {
        const genres = [];
        const matches = valueHtml.match(/<span\b[^>]*itemprop\s*=\s*["']genre["'][^>]*>[\s\S]*?<\/span>/gi) || [];
        matches.forEach(function (item) {
          const genre = htmlText_(item);
          if (genre && genres.indexOf(genre) === -1) genres.push(genre);
        });
        if (genres.length) result.genres = genres;
      }
    });
  }

  const durationBlock = extractFirstHtmlBlock_(post, "time", null, "itemprop", "duration") ||
    extractFirstHtmlBlock_(post, "td", null, "itemprop", "duration");
  const duration = durationBlock ? htmlText_(durationBlock) : "";
  if (duration) result.duration = duration;

  const translatorsBlock = extractFirstHtmlBlock_(post, "ul", "b-translators__list") ||
    extractFirstHtmlBlock_(post, "div", "b-translators__list") ||
    extractFirstHtmlBlockByAttribute_(post, "id", "translators-list");
  if (translatorsBlock) {
    let items = extractHtmlBlocksByClass_(translatorsBlock, "b-translator__item");
    // HDRezka's UL template uses sibling LI controls. Keep every item even
    // when a malformed or partial fragment confuses balanced-block extraction.
    const listItems = translatorsBlock.match(/<li\b[^>]*>[\s\S]*?<\/li>/gi) || [];
    const filteredListItems = listItems.filter(function (item) {
      const opening = item.match(/^<li\b[^>]*>/i);
      return opening && hasHtmlClass_(opening[0], "b-translator__item");
    });
    if (filteredListItems.length > items.length) items = filteredListItems;

    const translators = [];
    items.forEach(function (item) {
      const open = item.match(/^<([a-z][a-z0-9]*)\b[^>]*>/i);
      const openingTag = open ? open[0] : "";
      const className = getHtmlAttribute_(openingTag, "class") || getHtmlAttribute_(item, "class");
      const id = getHtmlAttribute_(openingTag, "data-translator_id") || getHtmlAttribute_(item, "data-translator_id");
      const titleAttr = getHtmlAttribute_(openingTag, "title");
      const name = (titleAttr || htmlText_(item)).trim();
      if (!name) return;
      const translator = { name: name };
      if (id && /^\d+$/.test(id)) translator.translatorId = id;
      translator.premium = /(?:^|\s)b-prem_translator(?:\s|$)/.test(className) ||
        hasHtmlClass_(item, "b-prem_translator");
      translator.active = /(?:^|\s)active(?:\s|$)/.test(className);
      const languageImage = extractFirstTag_(item, "img");
      const language = languageImage ?
        (getHtmlAttribute_(languageImage, "title") || getHtmlAttribute_(languageImage, "alt")) : "";
      if (language) translator.language = language;
      translators.push(translator);
    });
    if (translators.length) result.translators = translators;
  }

  // Popularity is a separate viewer-preference tooltip; it is not translator availability.
  const popularityHelp = extractFirstTagByClass_(post, "span", "b-rgstats__help");
  const popularityTitle = popularityHelp ? getHtmlAttribute_(popularityHelp, "title") : "";
  if (popularityTitle) {
    const tooltip = htmlEntityDecode_(popularityTitle);
    const rows = extractHtmlBlocksByClass_(tooltip, "b-rgstats__list_item");
    const popularity = [];
    rows.forEach(function (row, index) {
      const nameBlock = extractFirstTagByClass_(row, "span", "title") ||
        extractFirstTagByClass_(row, "div", "title");
      const percentBlock = extractFirstTagByClass_(row, "span", "count") ||
        extractFirstTagByClass_(row, "div", "count");
      if (!nameBlock || !percentBlock) return;
      const nameTag = nameBlock.match(/^<([a-z]+)/i)[1];
      const percentTag = percentBlock.match(/^<([a-z]+)/i)[1];
      const name = htmlText_(extractFirstHtmlBlock_(row, nameTag, "title"));
      const rawPercent = htmlText_(extractFirstHtmlBlock_(row, percentTag, "count"))
        .replace("%", "").replace(",", ".").trim();
      const percentage = rawPercent ? Number(rawPercent) : NaN;
      if (!name || !isFinite(percentage) || percentage < 0 || percentage > 100) return;
      popularity.push({ name: name, percentage: percentage, rank: index + 1 });
    });
    if (popularity.length) result.translationPopularity = popularity;
  }

  // Explicit HDRezka franchise relation only. The .td.rating field is ignored.
  const franchiseLink = extractFirstTagByClass_(post, "a", "b-post__franchise_link_title");
  const franchiseHref = franchiseLink ? getHtmlAttribute_(franchiseLink, "href") : "";
  if (franchiseHref && isApprovedHdrezkaPageUrl_(franchiseHref)) result.franchiseUrl = franchiseHref;
  const franchiseRows = extractHtmlBlocksByClass_(post, "b-post__partcontent_item");
  if (franchiseRows.length) {
    const parts = [];
    franchiseRows.forEach(function (row) {
      const titleBlock = extractFirstTagByClass_(row, "div", "title") ||
        extractFirstTagByClass_(row, "span", "title");
      const orderBlock = extractFirstTagByClass_(row, "div", "num") ||
        extractFirstTagByClass_(row, "span", "num");
      const yearBlock = extractFirstTagByClass_(row, "div", "year") ||
        extractFirstTagByClass_(row, "span", "year");
      if (!titleBlock) return;
      const titleTag = titleBlock.match(/^<([a-z]+)/i)[1];
      const title = htmlText_(extractFirstHtmlBlock_(row, titleTag, "title"));
      if (!title) return;
      const orderTag = orderBlock ? orderBlock.match(/^<([a-z]+)/i)[1] : "";
      const yearBlockTag = yearBlock ? yearBlock.match(/^<([a-z]+)/i)[1] : "";
      const orderText = orderBlock ? htmlText_(extractFirstHtmlBlock_(row, orderTag, "num")) : "";
      const yearText = yearBlock ? htmlText_(extractFirstHtmlBlock_(row, yearBlockTag, "year")) : "";
      const rowOpen = row.match(/^<([a-z][a-z0-9]*)\b[^>]*>/i);
      const rowClass = rowOpen ? getHtmlAttribute_(rowOpen[0], "class") : "";
      const titleHtml = extractFirstHtmlBlock_(row, titleTag, "title");
      const anchor = extractFirstTag_(titleHtml, "a");
      const href = (anchor && getHtmlAttribute_(anchor, "href")) ||
        (rowOpen ? getHtmlAttribute_(rowOpen[0], "data-url") : "");
      const part = {
        title: title,
        sourceOrder: /^\d+$/.test(orderText) ? Number(orderText) : parts.length + 1,
        current: /(?:^|\s)current(?:\s|$)/.test(rowClass)
      };
      const yearMatch = yearText.match(/\b((?:19|20|21)\d{2})\b/);
      if (yearMatch) part.year = Number(yearMatch[1]);
      if (href && isApprovedHdrezkaPageUrl_(href)) {
        part.url = href;
      } else if (part.current && canonical && isApprovedHdrezkaPageUrl_(canonical)) {
        // The current franchise row often omits href/data-url because it
        // represents the page already open. Reuse this page's canonical URL.
        part.url = canonical;
      }
      parts.push(part);
    });
    if (parts.length) result.franchiseParts = parts;
  }

  // Season/episode navigation is catalogue structure, not personal watch progress.
  const seasonItems = extractHtmlBlocksByClass_(post, "b-simple_season__item", "li");
  const seasonNavigation = [];
  seasonItems.forEach(function (seasonItem) {
    const seasonOpen = seasonItem.match(/^<li\b[^>]*>/i);
    if (!seasonOpen) return;
    const seasonNumberText = getHtmlAttribute_(seasonOpen[0], "data-tab_id");
    if (!/^\d+$/.test(seasonNumberText)) return;
    const seasonNumber = Number(seasonNumberText);
    const episodeListId = "simple-episodes-list-" + seasonNumber;
    const episodeList = extractFirstHtmlBlockByAttribute_(post, "id", episodeListId);
    if (!episodeList) return;
    const episodeItems = extractHtmlBlocksByClass_(episodeList, "b-simple_episode__item", "li");
    const episodes = [];
    episodeItems.forEach(function (episodeItem) {
      const episodeOpen = episodeItem.match(/^<li\b[^>]*>/i);
      if (!episodeOpen) return;
      const episodeNumberText = getHtmlAttribute_(episodeOpen[0], "data-episode_id");
      if (!/^\d+$/.test(episodeNumberText)) return;
      const quality = getHtmlAttribute_(episodeOpen[0], "data-cdn_quality");
      episodes.push({
        episodeNumber: Number(episodeNumberText),
        selected: /(?:^|\s)active(?:\s|$)/.test(getHtmlAttribute_(episodeOpen[0], "class")),
        quality: quality && quality !== "null" ? quality : null
      });
    });
    if (episodes.length) {
      seasonNavigation.push({
        seasonNumber: seasonNumber,
        selected: /(?:^|\s)active(?:\s|$)/.test(getHtmlAttribute_(seasonOpen[0], "class")),
        episodeCount: episodes.length,
        episodes: episodes
      });
    }
  });
  if (seasonNavigation.length) result.seasonNavigation = seasonNavigation;

  // The schedule's current-episode row is a source-side schedule marker.
  // It can differ from the active episode-selector item; do not treat either
  // marker as personal watch progress or infer player playback from it.
  // Its watch-action control is account-specific; never read or store that state.
  const selectedEpisodeRow = extractFirstHtmlBlock_(post, "tr", "current-episode");
  if (selectedEpisodeRow) {
    const positionCell = extractFirstHtmlBlock_(selectedEpisodeRow, "td", "td-1");
    const titleCell = extractFirstHtmlBlock_(selectedEpisodeRow, "td", "td-2");
    const dateCell = extractFirstHtmlBlock_(selectedEpisodeRow, "td", "td-4");
    const availabilityCell = extractFirstHtmlBlock_(selectedEpisodeRow, "td", "td-5");
    const positionText = positionCell ? htmlText_(positionCell) : "";
    const positionMatch = positionText.match(/(\d+)\s*сезон\s*(\d+)\s*серия/i);
    const episodeTitle = titleCell ? extractFirstHtmlBlock_(titleCell, "b", null) : "";
    const originalTitle = titleCell ? extractFirstHtmlBlock_(titleCell, "span", null) : "";
    const selected = {};
    if (positionMatch) {
      selected.seasonNumber = Number(positionMatch[1]);
      selected.episodeNumber = Number(positionMatch[2]);
    }
    const localizedTitle = episodeTitle ? htmlText_(episodeTitle) : "";
    const original = originalTitle ? htmlText_(originalTitle) : "";
    const releaseDate = dateCell ? htmlText_(dateCell) : "";
    if (localizedTitle) selected.title = localizedTitle;
    if (original) selected.originalTitle = original;
    if (releaseDate) selected.releaseDate = releaseDate;
    // The presence of a cell without .exists-episode is not an explicit
    // negative: upcoming schedule rows may contain a date or countdown.
    // Emit only source-confirmed positive availability; otherwise leave unknown.
    if (availabilityCell && /exists-episode/.test(availabilityCell)) {
      selected.available = true;
    }
    if (Object.keys(selected).length) result.selectedEpisode = selected;
  }

  // Episode schedule rows are catalogue data. Ignore all data-id and watch-action
  // attributes: those identify account actions and are not needed by the Tracker.
  const scheduleTables = extractHtmlBlocksByClass_(post, "b-post__schedule_table", "table");
  const episodeSchedule = [];
  scheduleTables.forEach(function (tableHtml, tableIndex) {
    // Collect all TR blocks in source order, regardless of row class.
    const rowBlocks = [];
    scanHtmlTagTokens_(tableHtml).forEach(function (token) {
      if (!token.closing && token.tagName === "tr") {
        const rowBlock = extractFirstHtmlBlock_(tableHtml.slice(token.start), "tr", null);
        if (rowBlock) rowBlocks.push(rowBlock);
      }
    });
    rowBlocks.forEach(function (rowHtml) {
      const positionCell = extractFirstHtmlBlock_(rowHtml, "td", "td-1");
      const titleCell = extractFirstHtmlBlock_(rowHtml, "td", "td-2");
      const dateCell = extractFirstHtmlBlock_(rowHtml, "td", "td-4");
      const availabilityCell = extractFirstHtmlBlock_(rowHtml, "td", "td-5");
      const positionLabel = positionCell ? htmlText_(positionCell) : "";
      const titleTag = titleCell ? extractFirstHtmlBlock_(titleCell, "b", null) : "";
      const originalTag = titleCell ? extractFirstHtmlBlock_(titleCell, "span", null) : "";
      const titleText = titleTag ? htmlText_(titleTag) : "";
      const originalText = originalTag ? htmlText_(originalTag) : "";
      if (!positionLabel && !titleText && !originalText) return;
      const item = { positionLabel: positionLabel };
      const yearPrefix = positionLabel.match(/^((?:19|20|21)\d{2})\s+сезон\s+(\d+)\s+серия$/i);
      const standardPosition = positionLabel.match(/^(\d+)\s*сезон\s*(\d+)\s*серия$/i);
      if (yearPrefix) {
        item.releaseYear = Number(yearPrefix[1]);
        item.episodeNumber = Number(yearPrefix[2]);
      } else if (standardPosition) {
        item.seasonNumber = Number(standardPosition[1]);
        item.episodeNumber = Number(standardPosition[2]);
      }
      if (titleText) item.title = titleText;
      if (originalText) item.originalTitle = originalText;
      const dateText = dateCell ? htmlText_(dateCell) : "";
      if (dateText) item.releaseDate = dateText;
      // An empty/non-marker cell is unknown or scheduled, not a confirmed
      // unavailable state. Only the explicit source marker means available.
      if (availabilityCell && /exists-episode/.test(availabilityCell)) {
        item.available = true;
      }
      item.selected = /(?:^|\s)current-episode(?:\s|$)/.test(
        getHtmlAttribute_((rowHtml.match(/^<tr\b[^>]*>/i) || [""])[0], "class")
      );
      episodeSchedule.push(item);
    });
  });
  if (episodeSchedule.length) result.episodeSchedule = episodeSchedule;

  return result;
}

function extractFirstHtmlBlock_(html, tagName, className, attrName, attrValue) {
  if (typeof html !== "string" || !/^[a-z][a-z0-9]*$/i.test(tagName)) return "";
  const wantedTag = tagName.toLowerCase();
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.closing || token.tagName !== wantedTag) continue;
    if (className) {
      const classes = getHtmlAttribute_(token.raw, "class").split(/\s+/);
      const required = className.split(/\s+/);
      if (!required.every(function (name) { return classes.indexOf(name) !== -1; })) continue;
    }
    if (attrName && getHtmlAttribute_(token.raw, attrName) !== attrValue) continue;
    if (token.selfClosing) return html.slice(token.start, token.end);
    let depth = 1;
    for (let j = i + 1; j < tokens.length; j++) {
      const nested = tokens[j];
      if (nested.tagName !== wantedTag) continue;
      if (nested.closing) depth--;
      else if (!nested.selfClosing) depth++;
      if (depth === 0) return html.slice(token.start, nested.end);
    }
  }
  return "";
}

/**
 * Tokenize HTML tags while respecting quoted '>' characters and skipping comments.
 * This is still a small fragment scanner, not a standards-compliant HTML parser.
 */
function scanHtmlTagTokens_(html) {
  const tokens = [];
  let cursor = 0;
  while (cursor < html.length) {
    const open = html.indexOf("<", cursor);
    if (open < 0) break;
    if (html.slice(open, open + 4) === "<!--") {
      const commentEnd = html.indexOf("-->", open + 4);
      cursor = commentEnd < 0 ? html.length : commentEnd + 3;
      continue;
    }
    let quote = "";
    let end = open + 1;
    for (; end < html.length; end++) {
      const ch = html.charAt(end);
      if (quote) {
        if (ch === quote) quote = "";
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        break;
      }
    }
    if (end >= html.length) break;
    const raw = html.slice(open, end + 1);
    const match = raw.match(/^<\s*(\/)?\s*([a-z][a-z0-9]*)\b/i);
    if (match) {
      const tagName = match[2].toLowerCase();
      const closing = !!match[1];
      const selfClosing = !closing && /\/\s*>$/.test(raw);
      tokens.push({
        start: open,
        end: end + 1,
        raw: raw,
        closing: closing,
        tagName: tagName,
        selfClosing: selfClosing
      });
      // Script/style bodies are raw text in HTML. Ignore tag-like strings
      // inside them so they cannot terminate an enclosing fragment.
      if (!closing && !selfClosing && (tagName === "script" || tagName === "style")) {
        const lowerHtml = html.toLowerCase();
        const closeStart = lowerHtml.indexOf("</" + tagName, end + 1);
        const closeEnd = closeStart < 0 ? -1 : html.indexOf(">", closeStart);
        if (closeStart < 0 || closeEnd < 0) {
          cursor = html.length;
          continue;
        }
        const closeRaw = html.slice(closeStart, closeEnd + 1);
        tokens.push({
          start: closeStart,
          end: closeEnd + 1,
          raw: closeRaw,
          closing: true,
          tagName: tagName,
          selfClosing: false
        });
        cursor = closeEnd + 1;
        continue;
      }
    }
    cursor = end + 1;
  }
  return tokens;
}

function extractFirstHtmlBlockByAttribute_(html, attributeName, attributeValue) {
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.closing || getHtmlAttribute_(token.raw, attributeName) !== attributeValue) continue;
    return extractFirstHtmlBlock_(html.slice(token.start), token.tagName);
  }
  return "";
}


function hasHtmlClass_(html, className) {
  const tokens = scanHtmlTagTokens_(html);
  return tokens.some(function (token) {
    return !token.closing &&
      getHtmlAttribute_(token.raw, "class").split(/\s+/).indexOf(className) !== -1;
  });
}

function extractFirstTagByClass_(html, tagName, className) {
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.closing || token.tagName !== tagName.toLowerCase()) continue;
    const classes = getHtmlAttribute_(token.raw, "class").split(/\s+/);
    if (classes.indexOf(className) !== -1) return token.raw;
  }
  return "";
}

/** Extract balanced HTML blocks carrying a required class, optionally by tag. */
function extractHtmlBlocksByClass_(html, className, tagName) {
  const blocks = [];
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.closing || (tagName && token.tagName !== tagName.toLowerCase())) continue;
    const classes = getHtmlAttribute_(token.raw, "class").split(/\s+/);
    if (classes.indexOf(className) === -1) continue;
    const block = extractFirstHtmlBlock_(html.slice(token.start), token.tagName, className);
    if (block) {
      blocks.push(block);
    }
  }
  return blocks;
}


function extractFirstTag_(html, tagName) {
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i].closing && tokens[i].tagName === tagName.toLowerCase()) return tokens[i].raw;
  }
  return "";
}


function getHtmlAttribute_(tagHtml, attributeName) {
  const escaped = attributeName;
  const re = new RegExp("(?:^|\\s)" + escaped + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i");
  const match = tagHtml.match(re);
  return match ? htmlEntityDecode_(match[1] || match[2] || match[3] || "") : "";
}

function extractMetaContent_(html, attrName, attrValue) {
  const tokens = scanHtmlTagTokens_(html);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token.closing && token.tagName === "meta" &&
        getHtmlAttribute_(token.raw, attrName) === attrValue) {
      return getHtmlAttribute_(token.raw, "content");
    }
  }
  return "";
}


function htmlText_(html) {
  // Remove raw-text blocks and comments before token-based tag stripping.
  const source = String(html || "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  const tokens = scanHtmlTagTokens_(source);
  const textParts = [];
  let cursor = 0;
  tokens.forEach(function (token) {
    if (token.start > cursor) textParts.push(source.slice(cursor, token.start));
    cursor = token.end;
  });
  if (cursor < source.length) textParts.push(source.slice(cursor));
  return htmlEntityDecode_(textParts.join(" ").replace(/\s+/g, " ")).trim();
}

function htmlEntityDecode_(value) {
  return String(value || "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, function (_, code) {
      const number = Number(code);
      return number >= 0 && number <= 0x10ffff ? String.fromCharCode(number) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, function (_, code) {
      const number = parseInt(code, 16);
      return number >= 0 && number <= 0x10ffff ? String.fromCharCode(number) : "";
    });
}

function isApprovedHdrezkaPageUrl_(value) {
  const normalized = normalizeCanonicalMetadataUrl_(value);
  if (!normalized || !/^https:\/\//i.test(normalized)) return false;
  const match = normalized.match(/^https:\/\/([^/:?#]+)/i);
  if (!match) return false;
  // Exact HTTPS hosts only. Do not trust arbitrary subdomains or lookalikes.
  return ["hdrezka-home.tv", "www.hdrezka-home.tv", "rezka.ag"].indexOf(match[1].toLowerCase()) !== -1;
}

function isSafeImageUrl_(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (/^https:\/\//i.test(value)) return true;
  return /^\/[^/]/.test(value);
}

/**
 * Extract the numeric HDRezka title identity from an approved canonical page URL.
 * The legacy rezkaId field is deliberately not consulted.
 */
function extractHdrezkaTitleIdFromUrl_(value) {
  const canonical = normalizeCanonicalMetadataUrl_(value);
  if (!canonical || !isApprovedHdrezkaPageUrl_(canonical)) return null;
  const pathOnly = canonical.replace(/[?#].*$/, "");
  const match = pathOnly.match(/\/(\d+)-[^/]+\.html$/i);
  return match ? match[1] : null;
}

/**
 * Pure read-only preview/merge for rich metadata. Existing records only.
 * Primary identity is transient titleId derived from the incoming canonical URL;
 * existing title IDs are derived from each record URL. Legacy rezkaId is untouched.
 * Exact canonical URL is a fallback only when titleId is absent.
 */
function previewMetadataEnrichment_(currentEntries, patches) {
  if (!Array.isArray(currentEntries) || !Array.isArray(patches)) {
    throw new Error("METADATA_INPUT_INVALID: expected entries and patches arrays.");
  }

  const entries = currentEntries.slice();
  const titleIdIndex = new Map();
  const urlIndex = new Map();
  currentEntries.forEach(function (entry, index) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error("METADATA_CURRENT_INVALID: invalid current record.");
    }
    if (entry.source !== APP.SOURCE) return;
    const titleId = extractHdrezkaTitleIdFromUrl_(entry.url);
    if (titleId) {
      if (!titleIdIndex.has(titleId)) titleIdIndex.set(titleId, []);
      titleIdIndex.get(titleId).push(index);
    }
    const url = normalizeCanonicalMetadataUrl_(entry.url);
    if (url && isApprovedHdrezkaPageUrl_(url)) {
      if (!urlIndex.has(url)) urlIndex.set(url, []);
      urlIndex.get(url).push(index);
    }
  });

  const seenTargets = new Set();
  const outcomes = [];
  const stats = {
    total: patches.length, matched: 0, unmatched: 0, ambiguous: 0,
    duplicatePatchTarget: 0, changed: 0, unchanged: 0, appended: 0
  };

  patches.forEach(function (patch, patchIndex) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      throw new Error("METADATA_PATCH_INVALID: invalid patch at index " + patchIndex);
    }

    const canonicalUrl = normalizeCanonicalMetadataUrl_(patch.url);
    const incomingUrlId = extractHdrezkaTitleIdFromUrl_(canonicalUrl);
    const suppliedTitleId = patch.titleId == null ? "" : String(patch.titleId).trim();
    let candidates = [];
    let matchBy = null;

    if (suppliedTitleId) {
      matchBy = "titleId";
      if (!/^\d+$/.test(suppliedTitleId) || !incomingUrlId || incomingUrlId !== suppliedTitleId) {
        stats.unmatched++;
        outcomes.push({
          patchIndex: patchIndex, outcome: "unmatched", matchBy: matchBy,
          reason: "titleId_url_mismatch", changedFields: []
        });
        return;
      }
      candidates = titleIdIndex.get(suppliedTitleId) || [];
    } else if (canonicalUrl && isApprovedHdrezkaPageUrl_(canonicalUrl)) {
      matchBy = "canonicalUrl";
      candidates = urlIndex.get(canonicalUrl) || [];
    }

    if (candidates.length === 0) {
      stats.unmatched++;
      outcomes.push({ patchIndex: patchIndex, outcome: "unmatched", matchBy: matchBy, changedFields: [] });
      return;
    }
    if (candidates.length !== 1) {
      stats.ambiguous++;
      outcomes.push({ patchIndex: patchIndex, outcome: "ambiguous_match", matchBy: matchBy, candidateCount: candidates.length, changedFields: [] });
      return;
    }

    const targetIndex = candidates[0];
    if (seenTargets.has(targetIndex)) {
      stats.duplicatePatchTarget++;
      outcomes.push({ patchIndex: patchIndex, outcome: "duplicate_patch_target", matchBy: matchBy, changedFields: [] });
      return;
    }
    seenTargets.add(targetIndex);

    const old = currentEntries[targetIndex];
    const next = Object.assign({}, old);
    const changedFields = [];
    const omittedFields = [];

    METADATA_ENRICHMENT_FIELDS.forEach(function (field) {
      if (!Object.prototype.hasOwnProperty.call(patch, field)) return;
      const value = patch[field];
      if (value === undefined || value === null || value === "") {
        omittedFields.push(field);
        return;
      }
      if (Array.isArray(value) && value.length === 0) {
        omittedFields.push(field);
        return;
      }
      if (JSON.stringify(next[field]) !== JSON.stringify(value)) {
        next[field] = value;
        changedFields.push(field);
      }
    });

    if (changedFields.length) {
      entries[targetIndex] = next;
      stats.changed++;
    } else {
      stats.unchanged++;
    }
    stats.matched++;
    outcomes.push({
      patchIndex: patchIndex,
      outcome: changedFields.length ? "matched_partial" : "matched_unchanged",
      matchBy: matchBy,
      targetIndex: targetIndex,
      changedFields: changedFields,
      omittedFields: omittedFields
    });
  });

  return { entries: entries, stats: stats, outcomes: outcomes, appendCount: 0 };
}

/**
 * Build a read-only candidate preview from a user-supplied saved HDRezka page.
 * Does not read or write the library, Drive, Sheets, or operation logs.
 */
/**
 * Read-only entry point for one saved title-page HTML capture.
 * Uses the existing parser and preview matcher; never writes to Drive or Sheets.
 * Deliberately omits legacy list-row IDs from the metadata patch.
 */
function previewMetadataHtmlEnrichment(html) {
  if (typeof html !== 'string' || !html.trim()) throw new Error('METADATA_HTML_REQUIRED: saved title-page HTML is required.');
  if (html.length > 1500000) throw new Error('METADATA_HTML_TOO_LARGE: saved page exceeds the 1.5 MB preview limit.');
  const patch = parseHdrezkaMetadataHtml_(html);
  const canonicalUrl = normalizeCanonicalMetadataUrl_(patch.url);
  if (!canonicalUrl || !isApprovedHdrezkaPageUrl_(canonicalUrl)) throw new Error('METADATA_CANONICAL_URL_MISSING: approved canonical HDRezka URL required.');
  patch.url = canonicalUrl;
  patch.titleId = extractHdrezkaTitleIdFromUrl_(canonicalUrl);
  delete patch.rezkaId;
  delete patch.id;
  const library = readLibrary_();
  const preview = previewMetadataEnrichment_(library.entries, [patch]);
  const outcome = preview.outcomes[0];
  const matchedEntry = outcome && Number.isInteger(outcome.targetIndex) ? library.entries[outcome.targetIndex] : null;
  const changedFields = outcome ? outcome.changedFields || [] : [];
  const fieldDiffs = matchedEntry ? changedFields.map(function (field) {
    return {
      field: field,
      oldValue: diagnosticPreviewValue_(matchedEntry[field]),
      newValue: diagnosticPreviewValue_(patch[field])
    };
  }) : [];
  return {
    ok: true, readOnly: true, source: 'saved_html_capture',
    libraryUpdatedAt: library.updatedAt || null, libraryTotal: library.entries.length,
    candidate: patch, stats: preview.stats, outcome: outcome,
    changedFields: changedFields, fieldDiffs: fieldDiffs,
    matchedTitle: matchedEntry ? String(matchedEntry.title || '') : null,
    appendCount: preview.appendCount
  };
}
function previewFranchiseCandidateHtml(html, expectedUrl, expectedRezkaId) {
  const expectedCanonical = normalizeCanonicalMetadataUrl_(expectedUrl);
  if (!expectedCanonical || !isApprovedHdrezkaPageUrl_(expectedCanonical)) {
    throw new Error("FRANCHISE_EXPECTED_URL_INVALID: approved HDRezka page URL required.");
  }
  const expectedId = String(expectedRezkaId == null ? "" : expectedRezkaId).trim();
  const expectedPathMatch = expectedCanonical.match(/\/(\d+)-[^/]+\.html$/i);
  if (!expectedId || !/^\d+$/.test(expectedId) ||
      !expectedPathMatch || expectedPathMatch[1] !== expectedId) {
    throw new Error("FRANCHISE_EXPECTED_ID_INVALID: URL and expected HDRezka ID do not match.");
  }

  const parsed = parseHdrezkaMetadataHtml_(html);
  const parsedCanonical = normalizeCanonicalMetadataUrl_(parsed.url);
  if (!parsedCanonical || !isApprovedHdrezkaPageUrl_(parsedCanonical)) {
    throw new Error("FRANCHISE_CANONICAL_MISSING: saved page must contain an approved canonical URL.");
  }
  const parsedPathMatch = parsedCanonical.match(/\/(\d+)-[^/]+\.html$/i);
  if (!parsedPathMatch || parsedPathMatch[1] !== expectedId) {
    throw new Error("FRANCHISE_ID_MISMATCH: saved page does not match the selected franchise part.");
  }

  // The host may be a supported mirror; stable numeric ID is the identity check.
  parsed.rezkaId = expectedId;
  const required = ["title", "original", "poster", "description", "releaseYear",
    "genres", "country", "imdbRating", "translators"];
  const optional = ["kind"];
  const isPresent = function (field) {
    const value = parsed[field];
    return value !== undefined && value !== null && value !== "" &&
      (!Array.isArray(value) || value.length > 0);
  };
  const present = required.filter(isPresent);
  const missing = required.filter(function (field) { return present.indexOf(field) === -1; });
  const optionalMissing = optional.filter(function (field) { return !isPresent(field); });
  return {
    ok: true,
    readOnly: true,
    identity: { rezkaId: expectedId, canonicalUrl: parsedCanonical },
    candidate: parsed,
    completeness: {
      present: present, missing: missing, optionalMissing: optionalMissing,
      presentCount: present.length, total: required.length
    }
  };
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("HDRezka Tracker — Google Edition")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/**
 * Run manually once from the Apps Script editor.
 * Creates a dedicated app folder, backup folder, logs sheet and empty library.
 * It never searches for or modifies an existing unrelated library.
 */
function setupGoogleEdition() {
  const props = PropertiesService.getScriptProperties();
  let root = getFolderIfExists_(props.getProperty("ROOT_FOLDER_ID"));
  if (!root) {
    root = DriveApp.createFolder(APP.ROOT_FOLDER_NAME);
    props.setProperty("ROOT_FOLDER_ID", root.getId());
  }

  let backup = getFolderIfExists_(props.getProperty("BACKUP_FOLDER_ID"));
  if (!backup) {
    backup = root.createFolder(APP.BACKUP_FOLDER_NAME);
    props.setProperty("BACKUP_FOLDER_ID", backup.getId());
  }

  let logId = props.getProperty("LOG_SHEET_ID");
  let logSheet = getSpreadsheetIfExists_(logId);
  if (!logSheet) {
    logSheet = SpreadsheetApp.create(APP.LOG_SHEET_NAME);
    const runs = logSheet.getSheets()[0];
    runs.setName("SYNC_RUNS");
    runs.appendRow(["runId", "startedAt", "finishedAt", "status", "action", "added", "updated", "total", "message"]);
    const events = logSheet.insertSheet("SYNC_EVENTS");
    events.appendRow(["eventId", "runId", "at", "level", "stage", "message"]);
    props.setProperty("LOG_SHEET_ID", logSheet.getId());
  }

  const file = findLibraryFile_(root);
  if (!file) {
    const initial = { version: 1, updatedAt: new Date().toISOString(), entries: [] };
    root.createFile(APP.LIBRARY_FILE, JSON.stringify(initial, null, 2), MimeType.PLAIN_TEXT);
  }

  return {
    ok: true,
    rootFolderUrl: root.getUrl(),
    backupFolderUrl: backup.getUrl(),
    logsUrl: logSheet.getUrl(),
    message: "Настройка завершена. Проверь ссылки и доступ к папке."
  };
}

function getAppInfo() {
  const configured = Boolean(PropertiesService.getScriptProperties().getProperty("ROOT_FOLDER_ID"));
  if (!configured) return { version: APP.VERSION, configured: false, libraryName: null, updatedAt: null, total: 0 };
  const data = readLibrary_();
  return { version: APP.VERSION, configured: true, libraryName: APP.LIBRARY_FILE,
    updatedAt: data.updatedAt, total: data.entries.length };
}

/**
 * Read-only inventory of the existing main Apps Script / Drive resources.
 * Does not create folders, files, sheets, properties, or change library.json.
 * Run from the Apps Script editor only after confirming this is the main project.
 */
function inspectGoogleEditionResources() {
  const props = PropertiesService.getScriptProperties();
  const rootId = props.getProperty("ROOT_FOLDER_ID");
  const backupId = props.getProperty("BACKUP_FOLDER_ID");
  const logId = props.getProperty("LOG_SHEET_ID");
  const report = {
    checkedAt: new Date().toISOString(),
    properties: {
      ROOT_FOLDER_ID: Boolean(rootId),
      BACKUP_FOLDER_ID: Boolean(backupId),
      LOG_SHEET_ID: Boolean(logId)
    },
    rootFolder: { exists: false, name: null },
    library: { fileCount: 0, valid: false, total: null, updatedAt: null, error: null },
    backupFolder: { exists: false, belongsToRoot: false, jsonCount: 0 },
    logs: { exists: false, hasRuns: false, hasEvents: false }
  };

  let root = null;
  if (rootId) {
    try {
      root = DriveApp.getFolderById(rootId);
      report.rootFolder.exists = true;
      report.rootFolder.name = root.getName();
      const files = root.getFilesByName("library.json");
      let libraryFile = null;
      while (files.hasNext()) {
        const candidate = files.next();
        report.library.fileCount++;
        if (!libraryFile) libraryFile = candidate;
      }
      if (report.library.fileCount === 1 && libraryFile) {
        try {
          const data = JSON.parse(libraryFile.getBlob().getDataAsString("UTF-8"));
          if (!data || !Array.isArray(data.entries)) throw new Error("Invalid library structure");
          report.library.valid = true;
          report.library.total = data.entries.length;
          report.library.updatedAt = data.updatedAt || null;
        } catch (err) {
          report.library.error = "library.json is invalid or does not contain an entries array.";
        }
      } else if (report.library.fileCount === 0) {
        report.library.error = "library.json not found";
      } else {
        report.library.error = "Multiple library.json files found";
      }
    } catch (err) {
      report.rootFolder.exists = false;
      report.library.error = "Root folder lookup failed; verify the existing main Script Property and access.";
    }
  }

  if (backupId) {
    try {
      const backup = DriveApp.getFolderById(backupId);
      report.backupFolder.exists = true;
      const parents = backup.getParents();
      while (parents.hasNext()) {
        if (rootId && parents.next().getId() === rootId) report.backupFolder.belongsToRoot = true;
      }
      const files = backup.getFiles();
      while (files.hasNext()) if (/\.json$/i.test(files.next().getName())) report.backupFolder.jsonCount++;
    } catch (err) {
      report.backupFolder.error = "Backup folder lookup failed; verify the existing main Script Property and access.";
    }
  }

  if (logId) {
    try {
      const ss = SpreadsheetApp.openById(logId);
      report.logs.exists = true;
      report.logs.hasRuns = Boolean(ss.getSheetByName("SYNC_RUNS"));
      report.logs.hasEvents = Boolean(ss.getSheetByName("SYNC_EVENTS"));
    } catch (err) {
      report.logs.error = "Log spreadsheet lookup failed; verify the existing main Script Property and access.";
    }
  }

  return report;
}


/**
 * Read-only schema inventory for migration planning.
 * Returns aggregate field statistics and redacted progress samples only.
 * Does not write to Drive, create backups, change properties, or expose titles,
 * local IDs, HDRezka IDs, URLs, notes, or other free-text personal data.
 * Run manually from the Apps Script editor on the existing main project.
 */
function previewLibrarySchemaInventory() {
  const data = readLibrary_();
  const entries = data.entries;
  const tracked = [
    "id", "rezkaId", "url", "source", "sourceSite", "kind",
    "season", "episode", "totalEpisodes", "status", "dubbing",
    "note", "notes", "rating", "userRating", "watchedAt",
    "lastViewedAt", "userStatus", "favorite"
  ];
  const fields = {};
  tracked.forEach(function (field) {
    const stats = { present: 0, missing: 0, null: 0, blank: 0, types: {} };
    entries.forEach(function (entry) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) {
        stats.missing++;
        return;
      }
      stats.present++;
      const value = entry[field];
      if (value === null) stats.null++;
      else if (value === "") stats.blank++;
      const type = Array.isArray(value) ? "array" : typeof value;
      stats.types[type] = (stats.types[type] || 0) + 1;
    });
    fields[field] = stats;
  });

  function distribution(field) {
    const counts = {};
    entries.forEach(function (entry) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) return;
      const value = entry[field];
      const key = value === null ? "[null]" :
        value === "" ? "[blank]" :
        typeof value === "object" ? (Array.isArray(value) ? "[array]" : "[object]") :
        String(value);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }

  const kindCounts = {};
  const sourceCounts = {};
  entries.forEach(function (entry) {
    const kind = String(entry.kind || "[missing]");
    const source = String(entry.source || "[missing]");
    kindCounts[kind] = (kindCounts[kind] || 0) + 1;
    sourceCounts[source] = (sourceCounts[source] || 0) + 1;
  });

  const samples = [];
  entries.forEach(function (entry, index) {
    if (samples.length >= 40) return;
    if (entry.season == null && entry.episode == null && entry.totalEpisodes == null) return;
    samples.push({
      index: index,
      kind: entry.kind || null,
      season: entry.season == null ? null : entry.season,
      episode: entry.episode == null ? null : entry.episode,
      totalEpisodes: entry.totalEpisodes == null ? null : entry.totalEpisodes,
      status: entry.status || null,
      source: entry.source || null,
      hasDubbing: Object.prototype.hasOwnProperty.call(entry, "dubbing")
    });
  });

  const report = {
    readOnly: true,
    generatedAt: new Date().toISOString(),
    libraryUpdatedAt: data.updatedAt,
    totalRecords: entries.length,
    kindCounts: kindCounts,
    sourceCounts: sourceCounts,
    fields: fields,
    valueDistributions: {
      season: distribution("season"),
      episode: distribution("episode"),
      totalEpisodes: distribution("totalEpisodes"),
      status: distribution("status"),
      dubbing: distribution("dubbing")
    },
    progressSamples: samples,
    samplesTruncated: entries.filter(function (entry) {
      return entry.season != null || entry.episode != null || entry.totalEpisodes != null;
    }).length > samples.length
  };
  console.log(JSON.stringify(report));
  return report;
}

function getAppData() {
  const data = readLibrary_();
  return { entries: data.entries, updatedAt: data.updatedAt, version: APP.VERSION };
}

/**
 * Replace library with optimistic concurrency protection.
 * Client must send updatedAt returned by getAppData().
 */
function validateNoSourceEntryLoss_(currentEntries, nextEntries) {
  const nextIds = new Set(nextEntries.map(function (entry) { return String(entry.id); }));
  (Array.isArray(currentEntries) ? currentEntries : []).forEach(function (entry) {
    if ((entry.source === APP.SOURCE || entry.rezkaId != null) &&
        !nextIds.has(String(entry.id))) {
      throw new Error("SOURCE_ENTRY_DELETE_BLOCKED: HDRezka records cannot be removed through ordinary save.");
    }
  });
}

function saveEntries(entries, expectedUpdatedAt, action) {
  validateEntries_(entries);
  if (entries.length > APP.MAX_ENTRIES) throw new Error("Слишком много записей.");

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error("Библиотека занята другим процессом. Повтори позже.");

  const runId = Utilities.getUuid();
  const started = new Date();
  try {
    const ctx = getContext_();
    logEvent_(runId, "lock_acquired", "info", "Блокировка библиотеки получена.");
    const current = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (!expectedUpdatedAt || current.updatedAt !== expectedUpdatedAt) {
      throw new Error("LIBRARY_CONFLICT: отсутствует или устарела версия библиотеки. Обнови страницу и повтори изменение.");
    }
    validateNoSourceEntryLoss_(current.entries, entries);
    createBackup_(ctx, current, started);
    logEvent_(runId, "backup_created", "info", "Резервная копия создана до записи.");
    const next = Object.assign({}, current, {
      updatedAt: new Date().toISOString(),
      entries: entries
    });
    ctx.file.setContent(JSON.stringify(next, null, 2));
    logEvent_(runId, "drive_write", "info", "Новая версия библиотеки записана.");

    const verified = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (JSON.stringify(verified) !== JSON.stringify(next)) {
      throw new Error("READBACK_MISMATCH: контрольное чтение не совпало. Не повторяй запись автоматически.");
    }

    logEvent_(runId, "read_back", "info", "Контрольное чтение подтвердило запись.");
    logRun_(runId, started, "success", action || "save", 0, 0, entries.length, "Запись и read-back подтверждены.");
    return { ok: true, updatedAt: verified.updatedAt, total: entries.length };
  } catch (err) {
    logRun_(runId, started, "error", action || "save", 0, 0, entries.length, safeMessage_(err));
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/** Preview initial migration of an existing library.json; only an empty target is allowed. */
function previewLibraryJsonImport(payload) {
  const incoming = parseLibraryText_(typeof payload === "string" ? payload : JSON.stringify(payload));
  if (incoming.entries.length > APP.MAX_ENTRIES) throw new Error("Слишком много записей в библиотеке.");
  const current = readLibrary_();
  if (current.entries.length !== 0) throw new Error("INITIAL_IMPORT_BLOCKED: начальный импорт разрешён только в пустую библиотеку.");
  return { currentTotal: 0, incomingTotal: incoming.entries.length,
    sourceVersion: incoming.version == null ? null : incoming.version,
    statusCounts: countStatuses_(incoming.entries),
    manualCount: incoming.entries.filter(e => e.source !== APP.SOURCE).length,
    rezkaCount: incoming.entries.filter(e => e.source === APP.SOURCE).length };
}

/** One-time import preserving IDs, order, user fields and unknown metadata. */
function commitLibraryJsonImport(payload, expectedUpdatedAt) {
  const incoming = parseLibraryText_(typeof payload === "string" ? payload : JSON.stringify(payload));
  if (incoming.entries.length > APP.MAX_ENTRIES) throw new Error("Слишком много записей в библиотеке.");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error("Библиотека занята другим процессом. Повтори позже.");
  const runId = Utilities.getUuid(); const started = new Date();
  try {
    const ctx = getContext_();
    logEvent_(runId, "lock_acquired", "info", "Получена блокировка для первоначального импорта.");
    const current = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (!expectedUpdatedAt || current.updatedAt !== expectedUpdatedAt) throw new Error("LIBRARY_CONFLICT: библиотека изменилась после предварительного просмотра.");
    if (current.entries.length !== 0) throw new Error("INITIAL_IMPORT_BLOCKED: импорт разрешён только в пустую Google Edition.");
    createBackup_(ctx, current, started);
    logEvent_(runId, "backup_created", "info", "Пустая библиотека сохранена перед импортом.");
    const next = Object.assign({}, incoming, { updatedAt: new Date().toISOString() });
    ctx.file.setContent(JSON.stringify(next, null, 2));
    logEvent_(runId, "drive_write", "info", "Первоначальная библиотека записана.");
    const verified = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (JSON.stringify(verified) !== JSON.stringify(next)) throw new Error("READBACK_MISMATCH: первоначальный импорт не прошёл контрольное чтение.");
    logEvent_(runId, "read_back", "info", "Первоначальный импорт подтверждён.");
    logRun_(runId, started, "success", "initial_library_import", incoming.entries.length, 0, verified.entries.length, "Initial library imported; read-back verified.");
    return { ok: true, total: verified.entries.length, updatedAt: verified.updatedAt };
  } catch (err) {
    logRun_(runId, started, "error", "initial_library_import", 0, 0, 0, safeMessage_(err)); throw err;
  } finally { lock.releaseLock(); }
}

function countStatuses_(entries) {
  return entries.reduce((counts, entry) => { const key = String(entry.status || "Без статуса"); counts[key] = (counts[key] || 0) + 1; return counts; }, {});
}

/**
 * Build a preview only. This function never writes to Drive.
 */
function previewHtmlImport(records) {
  validateImportRecords_(records);
  const current = readLibrary_().entries;
  const merged = mergeEntries_(current, records);
  return {
    currentTotal: current.length,
    incoming: records.length,
    added: merged.stats.added,
    updated: merged.stats.updated,
    unchanged: merged.stats.unchanged,
    duplicateIncoming: merged.stats.duplicateIncoming,
    resultTotal: merged.entries.length,
    changedFieldCounts: merged.changedFieldCounts,
    matchMethodCounts: merged.matchMethodCounts,
    sampleFieldChanges: merged.sampleFieldChanges,
    sample: merged.entries.slice(0, 12).map(function (entry) {
      return { title: entry.title, status: entry.status || "На потом", source: entry.source };
    })
  };
}

/**
 * Re-reads current data while holding the lock, re-merges, backs up, writes,
 * then verifies. User-owned and unknown fields are preserved from old records.
 */
function commitHtmlImport(records) {
  validateImportRecords_(records);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error("Библиотека занята другим процессом. Повтори позже.");

  const runId = Utilities.getUuid();
  const started = new Date();
  try {
    const ctx = getContext_();
    logEvent_(runId, "lock_acquired", "info", "Блокировка библиотеки получена для HTML-импорта.");
    const current = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    const merged = mergeEntries_(current.entries, records);

    if (!merged.stats.added && !merged.stats.updated) {
      logRun_(runId, started, "success", "html_import_no_changes", 0, 0, current.entries.length, "Импорт не изменил библиотеку.");
      return {
        ok: true, noChanges: true, added: 0, updated: 0,
        unchanged: merged.stats.unchanged, total: current.entries.length,
        updatedAt: current.updatedAt
      };
    }

    createBackup_(ctx, current, started);
    logEvent_(runId, "backup_created", "info", "Резервная копия создана перед HTML-импортом.");
    const next = Object.assign({}, current, {
      updatedAt: new Date().toISOString(),
      entries: merged.entries
    });
    ctx.file.setContent(JSON.stringify(next, null, 2));
    logEvent_(runId, "drive_write", "info", "Результат HTML-импорта записан.");
    const verified = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    validateEntries_(verified.entries);
    if (JSON.stringify(verified) !== JSON.stringify(next)) {
      throw new Error("READBACK_MISMATCH: результат импорта не прошёл контрольное чтение.");
    }

    logEvent_(runId, "read_back", "info", "Контрольное чтение HTML-импорта подтверждено.");
    logRun_(runId, started, "success", "html_import", merged.stats.added, merged.stats.updated,
      verified.entries.length, "HTML import завершён; read-back подтверждён.");
    return {
      ok: true, added: merged.stats.added, updated: merged.stats.updated,
      unchanged: merged.stats.unchanged, total: verified.entries.length,
      updatedAt: verified.updatedAt
    };
  } catch (err) {
    logRun_(runId, started, "error", "html_import", 0, 0, 0, safeMessage_(err));
    throw err;
  } finally {
    lock.releaseLock();
  }
}


/** Read recent operational history from the private log spreadsheet. */
function getOperationHistory(limit) {
  const id = PropertiesService.getScriptProperties().getProperty("LOG_SHEET_ID");
  if (!id) throw new Error("Журнал ещё не настроен. Запусти setupGoogleEdition().");
  const ss = SpreadsheetApp.openById(id);
  const sheet = ss.getSheetByName("SYNC_RUNS");
  if (!sheet || sheet.getLastRow() < 2) return { runs: [], url: ss.getUrl(), eventsUrl: ss.getUrl() };
  const count = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const start = Math.max(2, sheet.getLastRow() - count + 1);
  const values = sheet.getRange(start, 1, sheet.getLastRow() - start + 1, 9).getValues();
  const runs = values.reverse().map(function (r) {
    return { runId: String(r[0]), startedAt: r[1], finishedAt: r[2], status: String(r[3]),
      action: String(r[4]), added: Number(r[5]) || 0, updated: Number(r[6]) || 0,
      total: Number(r[7]) || 0, message: String(r[8] || "") };
  });
  return { runs: runs, url: ss.getUrl() };
}

/** List backup metadata only; never returns library contents. */
function getBackupList(limit) {
  const id = PropertiesService.getScriptProperties().getProperty("BACKUP_FOLDER_ID");
  const folder = getFolderIfExists_(id);
  const rootId = PropertiesService.getScriptProperties().getProperty("ROOT_FOLDER_ID");
  if (!folder || !rootId || !folderIsChildOf_(folder, rootId)) {
    throw new Error("Папка резервных копий недоступна или не принадлежит папке основного приложения.");
  }
  const files = folder.getFiles();
  const backups = [];
  while (files.hasNext()) {
    const f = files.next();
    if (!/\.json$/i.test(f.getName())) continue;
    backups.push({ id: f.getId(), name: f.getName(), createdAt: f.getDateCreated(), size: f.getSize() });
  }
  backups.sort(function(a,b){ return b.createdAt.getTime() - a.createdAt.getTime(); });
  return { backups: backups.slice(0, Math.min(Math.max(Number(limit)||30,1),100)) };
}

/** Restore a selected backup only after validating it; current state is backed up first. */
function restoreBackup(backupFileId, expectedUpdatedAt) {
  if (!backupFileId || typeof backupFileId !== "string") throw new Error("Не выбрана резервная копия.");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error("Библиотека занята другой операцией. Повтори позже.");
  const runId = Utilities.getUuid();
  const started = new Date();
  try {
    const ctx = getContext_();
    logEvent_(runId, "lock_acquired", "info", "Блокировка библиотеки получена для восстановления.");
    const current = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (!expectedUpdatedAt || current.updatedAt !== expectedUpdatedAt) {
      throw new Error("LIBRARY_CONFLICT: библиотека изменилась. Обнови страницу перед восстановлением.");
    }
    const backupFolder = getFolderIfExists_(PropertiesService.getScriptProperties().getProperty("BACKUP_FOLDER_ID"));
    if (!backupFolder) throw new Error("Папка резервных копий недоступна.");
    const file = DriveApp.getFileById(backupFileId);
    if (!file.getParents().hasNext()) throw new Error("Резервная копия не найдена в папке приложения.");
    const parents = file.getParents();
    let belongs = false;
    while (parents.hasNext()) if (parents.next().getId() === backupFolder.getId()) belongs = true;
    if (!belongs) throw new Error("Выбранный файл не принадлежит папке резервных копий приложения.");
    const restored = parseLibraryText_(file.getBlob().getDataAsString("UTF-8"));
    validateEntries_(restored.entries);
    createBackup_(ctx, current, started);
    logEvent_(runId, "backup_created", "info", "Текущее состояние сохранено перед восстановлением.");
    const next = Object.assign({}, restored, { updatedAt: new Date().toISOString() });
    ctx.file.setContent(JSON.stringify(next, null, 2));
    logEvent_(runId, "drive_write", "info", "Резервная копия записана как текущее состояние.");
    const verified = parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
    if (JSON.stringify(verified) !== JSON.stringify(next)) {
      throw new Error("READBACK_MISMATCH: восстановление не прошло контрольное чтение.");
    }
    logEvent_(runId, "read_back", "info", "Восстановление подтверждено контрольным чтением.");
    logRun_(runId, started, "success", "restore_backup", 0, 0, verified.entries.length, "Backup restored; read-back verified.");
    return { ok: true, total: verified.entries.length, updatedAt: verified.updatedAt };
  } catch (err) {
    logRun_(runId, started, "error", "restore_backup", 0, 0, 0, safeMessage_(err));
    throw err;
  } finally { lock.releaseLock(); }
}

/**
 * Keep read-only Preview diagnostics bounded and limited to source metadata.
 * Personal fields are never passed to this helper.
 */
function diagnosticPreviewValue_(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") return value.length > 180 ? value.slice(0, 177) + "..." : value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch (error) {
    return "[не удалось представить значение]";
  }
  if (serialized === undefined) return null;
  return serialized.length > 180 ? serialized.slice(0, 177) + "..." : serialized;
}

function mergeEntries_(currentEntries, incomingRecords) {
  const current = Array.isArray(currentEntries) ? currentEntries : [];
  // Keep the existing array order exactly. It may represent the user's current
  // HDRezka order and can contain manual records between imported records.
  const positionsByRezka = new Map();
  const positionsByUrl = new Map();
  const entries = current.map(function (entry, index) {
    if (entry.source === APP.SOURCE || entry.rezkaId != null) {
      const key = String(entry.rezkaId || entry.id);
      if (positionsByRezka.has(key)) {
        throw new Error("В текущей библиотеке повторяется HDRezka ID: " + key);
      }
      positionsByRezka.set(key, index);

      const canonicalUrl = normalizeCanonicalMetadataUrl_(entry.url);
      if (canonicalUrl) {
        if (!positionsByUrl.has(canonicalUrl)) positionsByUrl.set(canonicalUrl, []);
        positionsByUrl.get(canonicalUrl).push(index);
      }
    }
    return entry;
  });

  const seenIncoming = new Set();
  const seenTargets = new Set();
  const stats = { added: 0, updated: 0, unchanged: 0, duplicateIncoming: 0 };
  const changedFieldCounts = {};
  const matchMethodCounts = { rezkaId: 0, canonicalUrl: 0 };
  const sampleFieldChanges = [];

  incomingRecords.forEach(function (raw) {
    const record = normalizeImportedRecord_(raw);
    const key = String(record.rezkaId || record.id);
    if (seenIncoming.has(key)) {
      stats.duplicateIncoming++;
      throw new Error("В HTML обнаружен повторяющийся HDRezka ID: " + key);
    }
    seenIncoming.add(key);

    // Stable HDRezka ID is the primary key. URL is a conservative fallback
    // for legacy imports whose old ID came from the title-page slug.
    const idIndex = positionsByRezka.get(key);
    const canonicalUrl = normalizeCanonicalMetadataUrl_(record.url);
    const urlCandidates = canonicalUrl ? (positionsByUrl.get(canonicalUrl) || []) : [];
    let existingIndex;
    let matchBy = null;

    if (idIndex !== undefined) {
      if (urlCandidates.length > 1) {
        throw new Error("Неоднозначное сопоставление по URL HDRezka: " + canonicalUrl);
      }
      if (urlCandidates.length === 1 && urlCandidates[0] !== idIndex) {
        throw new Error("Конфликт идентичности импорта: HDRezka ID и URL указывают на разные записи (" + key + ").");
      }
      existingIndex = idIndex;
      matchBy = "rezkaId";
    } else if (urlCandidates.length === 1) {
      existingIndex = urlCandidates[0];
      matchBy = "canonicalUrl";
    } else if (urlCandidates.length > 1) {
      throw new Error("Неоднозначное сопоставление по URL HDRezka: " + canonicalUrl);
    }

    if (existingIndex === undefined) {
      positionsByRezka.set(key, entries.length);
      entries.push(record);
      if (canonicalUrl) {
        if (!positionsByUrl.has(canonicalUrl)) positionsByUrl.set(canonicalUrl, []);
        positionsByUrl.get(canonicalUrl).push(entries.length - 1);
      }
      stats.added++;
      return;
    }

    if (seenTargets.has(existingIndex)) {
      throw new Error("Несколько входящих записей указывают на одну запись библиотеки (ID " + key + ").");
    }
    seenTargets.add(existingIndex);
    if (matchBy && Object.prototype.hasOwnProperty.call(matchMethodCounts, matchBy)) {
      matchMethodCounts[matchBy]++;
    }

    const old = entries[existingIndex];
    const oldCanonicalUrl = normalizeCanonicalMetadataUrl_(old.url);
    const next = Object.assign({}, old);
    SOURCE_FIELDS.forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(record, field) &&
          record[field] !== undefined && record[field] !== null && record[field] !== "") {
        next[field] = record[field];
      }
    });
    // Explicitly preserve all user fields, even if a parser accidentally emits them.
    USER_FIELDS.forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(old, field)) next[field] = old[field];
    });
    // Preserve every unknown field and the stable local ID.
    next.id = old.id;
    next.source = old.source || APP.SOURCE;

    const changedFields = SOURCE_FIELDS.filter(function (field) {
      return JSON.stringify(old[field]) !== JSON.stringify(next[field]);
    });
    if (changedFields.length) {
      stats.updated++;
      changedFields.forEach(function (field) {
        changedFieldCounts[field] = (changedFieldCounts[field] || 0) + 1;
      });
      if (sampleFieldChanges.length < 20) {
        const diagnosticValueFields = [
          "rezkaId", "date", "rezkaOrder", "dubbing",
          "season", "episode", "availableUpdate", "poster"
        ];
        const fieldValues = {};
        changedFields.forEach(function (field) {
          if (diagnosticValueFields.indexOf(field) === -1) return;
          fieldValues[field] = {
            oldValue: diagnosticPreviewValue_(old[field]),
            newValue: diagnosticPreviewValue_(next[field])
          };
        });
        sampleFieldChanges.push({
          title: old.title || next.title,
          rezkaId: key,
          matchBy: matchBy,
          changedFields: changedFields,
          fieldValues: fieldValues
        });
      }
    } else {
      stats.unchanged++;
    }
    entries[existingIndex] = next;
    positionsByRezka.set(key, existingIndex);
    if (oldCanonicalUrl && oldCanonicalUrl !== canonicalUrl) {
      const oldUrlTargets = (positionsByUrl.get(oldCanonicalUrl) || []).filter(function (index) {
        return index !== existingIndex;
      });
      if (oldUrlTargets.length) positionsByUrl.set(oldCanonicalUrl, oldUrlTargets);
      else positionsByUrl.delete(oldCanonicalUrl);
    }
    if (canonicalUrl) {
      const newUrlTargets = positionsByUrl.get(canonicalUrl) || [];
      if (newUrlTargets.indexOf(existingIndex) === -1) newUrlTargets.push(existingIndex);
      positionsByUrl.set(canonicalUrl, newUrlTargets);
    }
  });

  validateEntries_(entries);
  return {
    entries: entries,
    stats: stats,
    changedFieldCounts: changedFieldCounts,
    matchMethodCounts: matchMethodCounts,
    sampleFieldChanges: sampleFieldChanges
  };
}

function normalizeImportedRecord_(raw) {
  const title = String(raw.title || "").trim();
  const rezkaId = String(raw.rezkaId || raw.id || "").trim();
  if (!title || !rezkaId) throw new Error("Импортированная запись не содержит название или HDRezka ID.");
  const clean = {};
  SOURCE_FIELDS.forEach(function (field) {
    if (Object.prototype.hasOwnProperty.call(raw, field)) clean[field] = raw[field];
  });
  clean.id = raw.id != null ? raw.id : "rezka-" + rezkaId;
  clean.rezkaId = rezkaId;
  clean.title = title;
  clean.source = APP.SOURCE;
  // New imported records need a stable initial user status; existing statuses are preserved by mergeEntries_.
  clean.status = raw.status || "На потом";
  if (!clean.kind) clean.kind = "Аниме";
  if (clean.rezkaOrder != null) clean.rezkaOrder = Number(clean.rezkaOrder) || 0;
  return clean;
}

function validateImportRecords_(records) {
  if (!Array.isArray(records) || !records.length) throw new Error("В HTML не найдено ни одной записи. Импорт остановлен.");
  if (records.length > APP.MAX_IMPORT_RECORDS) throw new Error("Слишком много записей в одном импорте.");
  const ids = new Set();
  records.forEach(function (r, i) {
    if (!r || typeof r !== "object" || Array.isArray(r)) throw new Error("Некорректная запись импорта №" + (i + 1));
    if (!String(r.title || "").trim()) throw new Error("У записи №" + (i + 1) + " отсутствует название.");
    const id = String(r.rezkaId || r.id || "").trim();
    if (!id) throw new Error("У записи №" + (i + 1) + " отсутствует ID HDRezka.");
    if (ids.has(id)) throw new Error("Повторяющийся ID в импортируемом HTML: " + id);
    ids.add(id);
  });
}

function validateEntries_(entries) {
  if (!Array.isArray(entries)) throw new Error("Ожидался массив записей.");
  const ids = new Set();
  const rezkaIds = new Set();
  entries.forEach(function (e, i) {
    if (!e || typeof e !== "object" || Array.isArray(e)) throw new Error("Некорректная запись №" + (i + 1));
    if (!["string", "number"].includes(typeof e.id) || !String(e.id).trim()) throw new Error("Некорректный ID записи №" + (i + 1));
    const id = String(e.id);
    if (ids.has(id)) throw new Error("Повторяется ID: " + id);
    ids.add(id);
    if (e.source === APP.SOURCE || e.rezkaId != null) {
      const rid = String(e.rezkaId || e.id);
      if (rezkaIds.has(rid)) throw new Error("Повторяется HDRezka ID: " + rid);
      rezkaIds.add(rid);
    }
    if (typeof e.title !== "string" || !e.title.trim() || e.title.length > 500) {
      throw new Error("Некорректное название записи №" + (i + 1));
    }
    if (Object.prototype.hasOwnProperty.call(e, "userProgress") && e.userProgress != null) {
      const progress = e.userProgress;
      if (!progress || typeof progress !== "object" || Array.isArray(progress) ||
          !Number.isInteger(progress.season) || progress.season < 1 ||
          !Number.isInteger(progress.episode) || progress.episode < 1 ||
          typeof progress.updatedAt !== "string" || !isFinite(Date.parse(progress.updatedAt))) {
        throw new Error("Некорректный личный прогресс записи №" + (i + 1));
      }
    }
  });
}

function readLibrary_() {
  const ctx = getContext_();
  return parseLibraryText_(ctx.file.getBlob().getDataAsString("UTF-8"));
}

function parseLibraryText_(text) {
  let data;
  try { data = JSON.parse(text); }
  catch (e) { throw new Error("library.json повреждён или содержит неверный JSON. Запись запрещена."); }
  if (!data || !Array.isArray(data.entries)) throw new Error("library.json не содержит массив entries. Запись запрещена.");
  validateEntries_(data.entries);
  // Preserve the complete top-level document shape and unknown metadata.
  // Older libraries use `version`; do not silently migrate them to another schema.
  return Object.assign({}, data, {
    updatedAt: data.updatedAt || null,
    entries: data.entries
  });
}

function getContext_() {
  const props = PropertiesService.getScriptProperties();
  const rootId = props.getProperty("ROOT_FOLDER_ID");
  if (!rootId) throw new Error("Приложение ещё не настроено. Запусти setupGoogleEdition() из редактора Apps Script.");
  const root = getFolderIfExists_(rootId);
  if (!root) throw new Error("Папка приложения не найдена или нет доступа. Повторно проверь настройку.");
  const file = findLibraryFile_(root);
  if (!file) throw new Error("library.json не найден. Запусти setupGoogleEdition().");
  return { root: root, file: file };
}

function findLibraryFile_(folder) {
  const files = folder.getFilesByName(APP.LIBRARY_FILE);
  let found = null;
  while (files.hasNext()) {
    const f = files.next();
    if (found) throw new Error("В папке приложения несколько library.json. Ничего не записано.");
    found = f;
  }
  return found;
}

function createBackup_(ctx, current, started) {
  const backupId = PropertiesService.getScriptProperties().getProperty("BACKUP_FOLDER_ID");
  const backup = getFolderIfExists_(backupId);
  const rootId = PropertiesService.getScriptProperties().getProperty("ROOT_FOLDER_ID");
  if (!backup || !rootId || !folderIsChildOf_(backup, rootId)) {
    throw new Error("Папка резервных копий недоступна или не принадлежит папке основного приложения. Запись запрещена.");
  }
  const name = "library-" + started.toISOString().replace(/[:.]/g, "-") + ".json";
  backup.createFile(name, JSON.stringify(current, null, 2), MimeType.PLAIN_TEXT);
}

function getFolderIfExists_(id) {
  if (!id) return null;
  try { return DriveApp.getFolderById(id); } catch (e) { return null; }
}
function folderIsChildOf_(folder, parentId) {
  if (!folder || !parentId) return false;
  const parents = folder.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === parentId) return true;
  }
  return false;
}
function getSpreadsheetIfExists_(id) {
  if (!id) return null;
  try { return SpreadsheetApp.openById(id); } catch (e) { return null; }
}

function logEvent_(runId, stage, level, message) {
  try {
    const id = PropertiesService.getScriptProperties().getProperty("LOG_SHEET_ID");
    if (!id) return;
    const ss = SpreadsheetApp.openById(id);
    const sheet = ss.getSheetByName("SYNC_EVENTS");
    if (!sheet) return;
    const safe = String(message || "").replace(/https?:\/\/\S+/gi, "[url]").slice(0, 450);
    sheet.appendRow([Utilities.getUuid(), runId, new Date(), level, stage, safe]);
  } catch (e) {
    // Keep the primary operation outcome; log failures are surfaced by runtime checks.
  }
}

function logRun_(runId, started, status, action, added, updated, total, message) {
  try {
    const id = PropertiesService.getScriptProperties().getProperty("LOG_SHEET_ID");
    if (!id) return;
    const ss = SpreadsheetApp.openById(id);
    const now = new Date();
    const safe = String(message || "").replace(/https?:\/\/\S+/gi, "[url]").slice(0, 450);
    ss.getSheetByName("SYNC_RUNS").appendRow([runId, started, now, status, action, added, updated, total, safe]);
    ss.getSheetByName("SYNC_EVENTS").appendRow([Utilities.getUuid(), runId, now, status, "complete", safe]);
  } catch (e) {
    // Logging failures must never hide the primary operation result.
  }
}

function safeMessage_(err) {
  return String(err && err.message ? err.message : err).slice(0, 450);
}

/**
 * Pure, read-only comparison of an explicitly supplied public observation
 * against explicit personal progress. This function performs no acquisition,
 * persistence, scheduling, or mutation of the record.
 *
 * observation.outcome is an acquisition-layer assertion. A caller must only
 * pass "complete" after independently validating capture completeness.
 */
function derivePublicProgressUpdate_(record, observation) {
  const unknown = reason => ({ state: "unknown", reason: reason });
  if (!record || !observation || !Array.isArray(observation.scheduleRows)) {
    return unknown("invalid-input");
  }
  if (observation.outcome !== "complete" && observation.outcome !== "partial") {
    return unknown("observation-not-usable");
  }

  const progress = record.userProgress;
  if (!progress || !Number.isInteger(progress.season) || progress.season < 1 ||
      !Number.isInteger(progress.episode) || progress.episode < 1) {
    return unknown("no-explicit-progress");
  }

  const identities = new Map();
  let ambiguous = false;
  for (const row of observation.scheduleRows) {
    if (!row || !Number.isInteger(row.seasonNumber) || row.seasonNumber < 1 ||
        !Number.isInteger(row.episodeNumber) || row.episodeNumber < 1) continue;
    const key = row.seasonNumber + ":" + row.episodeNumber;
    const state = row.available === true ? "available" :
      (Object.prototype.hasOwnProperty.call(row, "available") ? "explicit-nonavailable" : "unknown");
    const previous = identities.get(key);
    if (previous && previous !== state &&
        (previous === "available" || state === "available") &&
        (previous === "explicit-nonavailable" || state === "explicit-nonavailable")) {
      ambiguous = true;
      identities.set(key, "ambiguous");
    } else if (!previous || (previous === "unknown" && state === "available")) {
      identities.set(key, state);
    }
  }

  const candidates = [];
  for (const [key, state] of identities.entries()) {
    if (state !== "available" && state !== "ambiguous") continue;
    const parts = key.split(":").map(Number);
    const seasonNumber = parts[0], episodeNumber = parts[1];
    if (state === "ambiguous") {
      ambiguous = true;
      continue;
    }
    if (seasonNumber > progress.season) {
      candidates.push({ kind: "newer-season", seasonNumber: seasonNumber, episodeNumber: episodeNumber });
    } else if (seasonNumber === progress.season &&
        episodeNumber > progress.episode && record.status !== "Просмотрено") {
      candidates.push({ kind: "same-season", seasonNumber: seasonNumber, episodeNumber: episodeNumber });
    }
  }

  candidates.sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
  if (candidates.length) {
    const candidate = candidates[0];
    return {
      state: "update",
      kind: candidate.kind,
      seasonNumber: candidate.seasonNumber,
      episodeNumber: candidate.episodeNumber
    };
  }
  if (observation.outcome === "partial") return unknown("partial-observation");
  if (ambiguous) return unknown("conflicting-schedule-rows");
  return { state: "none", reason: "complete-observation-no-qualifying-available-row" };
}
