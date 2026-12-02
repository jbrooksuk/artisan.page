export const versionPriority = (version) => {
  return {
    '13.x': 1.0,
    '12.x': 0.9,
    '11.x': 0.8,
    '10.x': 0.7,
    '9.x': 0.5,
  }[version] || 0.4
}

export const changeFrequency = (version) => {
  return {
    '13.x': 'weekly',
    '12.x': 'weekly',
    '11.x': 'weekly',
    '10.x': 'weekly',
  }[version] || 'monthly'
}

export const lastMod = (version) => {
  return {
    '8.x': '2023-01-24',
    '7.x': '2021-03-03',
    '6.x': '2022-09-06',
    '5.x': '2020-02-26',
  }[version] || new Date().toISOString().split('T')[0]
}

export function sitemapEntries(routes) {
  return routes.map(({ path, version }) => ({
    loc: `/${path}`,
    lastmod: lastMod(version),
    changefreq: version ? changeFrequency(version) : 'weekly',
    priority: version ? versionPriority(version) : 1,
  }))
}
