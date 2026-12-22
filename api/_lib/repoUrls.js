// Catalogue PDFs are GitHub Release assets. Older DB rows still point at the
// pre-transfer repo owner; rewrite those URLs to the current repo on publish so
// the regenerated families.json never reintroduces the old owner.

const LEGACY_REPO_URL = 'https://github.com/nareshh3105/siechem-website/';

function normalizeDatasheetUrls(data, repo) {
  if (!data || !Array.isArray(data.datasheets)) return data;
  const currentRepoUrl = `https://github.com/${repo}/`;
  return {
    ...data,
    datasheets: data.datasheets.map(d =>
      typeof d.url === 'string' && d.url.startsWith(LEGACY_REPO_URL)
        ? { ...d, url: currentRepoUrl + d.url.slice(LEGACY_REPO_URL.length) }
        : d
    )
  };
}

module.exports = { normalizeDatasheetUrls, LEGACY_REPO_URL };
