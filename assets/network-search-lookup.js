/**
 * Outside-agency searches of Crossville PD's Flock network
 * (records.html#network-sharing). Works in the browser and under Node.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.NetworkSearchLookup = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DEFAULT_CSV_URL = "docs/Crossville_Network_Searches_by_Agency.csv";

  function parseCsv(text) {
    var rows = [];
    var field = "";
    var row = [];
    var inQuotes = false;
    var src = String(text || "").replace(/^﻿/, "");
    var i;
    var ch;

    function endField() {
      row.push(field);
      field = "";
    }
    function endRow() {
      endField();
      if (row.length > 1 || row[0] !== "") {
        rows.push(row);
      }
      row = [];
    }

    for (i = 0; i < src.length; i += 1) {
      ch = src.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (src.charAt(i + 1) === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        endField();
      } else if (ch === "\n") {
        endRow();
      } else if (ch !== "\r") {
        field += ch;
      }
    }
    if (field !== "" || row.length) {
      endRow();
    }
    return rows;
  }

  function csvToRecords(text) {
    var table = parseCsv(text);
    if (!table.length) {
      return [];
    }
    var records = table.slice(1).map(function (cells) {
      return {
        agency: String(cells[0] || "").trim(),
        count: parseInt(String(cells[1] || "").replace(/[^\d]/g, ""), 10) || 0,
      };
    });
    records.sort(function (a, b) {
      return b.count - a.count || a.agency.localeCompare(b.agency);
    });
    records.forEach(function (row, i) {
      row.rank = i + 1;
    });
    return records;
  }

  function totalCount(records) {
    return (records || []).reduce(function (sum, row) {
      return sum + row.count;
    }, 0);
  }

  function filterRows(records, query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) {
      return (records || []).slice();
    }
    return (records || []).filter(function (row) {
      return row.agency.toLowerCase().indexOf(q) !== -1;
    });
  }

  function sortRows(records, sortBy) {
    var copy = (records || []).slice();
    copy.sort(function (a, b) {
      if (sortBy === "count-asc") {
        return a.count - b.count || a.agency.localeCompare(b.agency);
      }
      if (sortBy === "name-asc") {
        return a.agency.localeCompare(b.agency) || a.rank - b.rank;
      }
      return a.rank - b.rank;
    });
    return copy;
  }

  function pageRows(records, page, pageSize) {
    var size = Math.max(1, pageSize || 25);
    var pages = Math.max(1, Math.ceil(records.length / size));
    var current = Math.min(Math.max(1, page || 1), pages);
    var start = (current - 1) * size;
    return {
      rows: records.slice(start, start + size),
      page: current,
      pages: pages,
      start: records.length ? start + 1 : 0,
      end: Math.min(start + size, records.length),
    };
  }

  function formatCount(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function formatShare(count, total) {
    if (!total) {
      return "0%";
    }
    var pct = (count / total) * 100;
    if (pct > 0 && pct < 0.01) {
      return "<0.01%";
    }
    return pct.toFixed(2) + "%";
  }

  function initNetworkLookup(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc) {
      return;
    }
    var roots = doc.querySelectorAll("[data-network-lookup]");
    Array.prototype.forEach.call(roots, function (root) {
      var url = root.getAttribute("data-csv-url") || DEFAULT_CSV_URL;
      var search = root.querySelector("[data-network-search]");
      var sort = root.querySelector("[data-network-sort]");
      var size = root.querySelector("[data-network-page-size]");
      var clear = root.querySelector("[data-network-clear]");
      var status = root.querySelector("[data-network-status]");
      var body = root.querySelector("[data-network-body]");
      var prev = root.querySelector("[data-network-prev]");
      var next = root.querySelector("[data-network-next]");
      var state = { records: [], total: 0, page: 1 };

      function render() {
        var rows = sortRows(filterRows(state.records, search && search.value), sort && sort.value);
        var pg = pageRows(rows, state.page, parseInt(size && size.value, 10) || 25);
        state.page = pg.page;
        body.textContent = "";
        if (!pg.rows.length) {
          var tr = doc.createElement("tr");
          var td = doc.createElement("td");
          td.colSpan = 4;
          td.textContent = "No agencies match that search.";
          tr.appendChild(td);
          body.appendChild(tr);
        }
        pg.rows.forEach(function (row) {
          var tr = doc.createElement("tr");
          [
            formatCount(row.rank),
            row.agency || "(blank in city file)",
            formatCount(row.count),
            formatShare(row.count, state.total),
          ].forEach(function (text) {
            var td = doc.createElement("td");
            td.textContent = text;
            tr.appendChild(td);
          });
          body.appendChild(tr);
        });
        if (status) {
          status.textContent =
            "Showing " + formatCount(pg.start) + "–" + formatCount(pg.end) +
            " of " + formatCount(rows.length) + " agencies (page " +
            pg.page + " of " + pg.pages + ").";
        }
        if (prev) prev.disabled = pg.page <= 1;
        if (next) next.disabled = pg.page >= pg.pages;
      }

      function reset() {
        state.page = 1;
        render();
      }

      if (search) search.addEventListener("input", reset);
      if (sort) sort.addEventListener("change", reset);
      if (size) size.addEventListener("change", reset);
      if (clear) {
        clear.addEventListener("click", function () {
          if (search) search.value = "";
          if (sort) sort.value = "count-desc";
          reset();
        });
      }
      if (prev) {
        prev.addEventListener("click", function () {
          state.page -= 1;
          render();
        });
      }
      if (next) {
        next.addEventListener("click", function () {
          state.page += 1;
          render();
        });
      }

      fetch(url)
        .then(function (res) {
          if (!res.ok) {
            throw new Error("HTTP " + res.status);
          }
          return res.text();
        })
        .then(function (text) {
          state.records = csvToRecords(text);
          state.total = totalCount(state.records);
          render();
        })
        .catch(function () {
          if (status) {
            status.textContent = "Could not load the table. Download the CSV instead.";
          }
        });
    });
  }

  return {
    parseCsv: parseCsv,
    csvToRecords: csvToRecords,
    totalCount: totalCount,
    filterRows: filterRows,
    sortRows: sortRows,
    pageRows: pageRows,
    formatShare: formatShare,
    initNetworkLookup: initNetworkLookup,
  };
});
