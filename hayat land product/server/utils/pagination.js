/**
 * Generic pagination/search/sort helper used by the JSON-fallback routes.
 * (When Supabase is configured, equivalent behaviour is achieved with
 * `.range()`, `.ilike()` and `.order()` directly on the query builder.)
 */
export function paginate(items, { page = 1, pageSize = 20, search, searchFields = [], sortBy, sortDir = "asc", filters = {} } = {}) {
  let result = [...items];

  if (search && searchFields.length) {
    const needle = String(search).toLowerCase();
    result = result.filter((item) =>
      searchFields.some((field) => String(item[field] ?? "").toLowerCase().includes(needle))
    );
  }

  Object.entries(filters).forEach(([field, value]) => {
    if (value === undefined || value === null || value === "") return;
    result = result.filter((item) => String(item[field]) === String(value));
  });

  if (sortBy) {
    result.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return sortDir === "desc" ? -cmp : cmp;
    });
  }

  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const data = result.slice(start, start + pageSize);

  return {
    data,
    pagination: { page: safePage, pageSize, total, totalPages },
  };
}

/** Parses page/pageSize/sortDir query params safely with sane bounds. */
export function parseListQuery(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(200, Math.max(1, parseInt(query.pageSize, 10) || 20));
  const sortDir = query.sortDir === "desc" ? "desc" : "asc";
  return {
    page,
    pageSize,
    search: query.search ? String(query.search) : undefined,
    sortBy: query.sortBy ? String(query.sortBy) : undefined,
    sortDir,
  };
}
