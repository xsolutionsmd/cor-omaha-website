import './build.mjs'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'

const pages = [
  '/', '/get-involved/', '/contact/', '/contact/newsletter-signup/',
  '/about-us/', '/about-us/our-story/', '/about-us/leadership/', '/about-us/cor-news/', '/about-us/calendar-of-events/',
  '/worship/', '/worship/worship-services/', '/worship/the-resurrection-choir/',
  '/what-we-do/', '/what-we-do/ministries/', '/what-we-do/education/', '/what-we-do/benedictine-way/',
  '/what-we-do/outreach/', '/what-we-do/outreach/annual-events/', '/what-we-do/outreach/ecumenical-worship/',
  '/what-we-do/outreach/food-security-2/', '/what-we-do/outreach/north-omaha/', '/what-we-do/outreach/volunteer/'
]
const posts = [
  '/2023/11/01/diocese-extends-suspension-of-public-worship-through-may-10th/',
  '/2023/11/01/episcopal-diocese-of-nebraska-suspends-public-worship/',
  '/2023/11/01/black-history-month-at-cor/'
]

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = 'dist' + path + (path.endsWith('/') ? 'index.html' : '')
  if (statSync(file, { throwIfNoEntry: false })?.isFile()) res.end(readFileSync(file))
  else res.writeHead(404).end(readFileSync('dist/404.html'))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
const fetched = new Map()
async function get(path, from = '', status = 200) {
  if (!fetched.has(path)) {
    const res = await fetch(origin + path)
    assert.equal(res.status, status, `${path} from ${from} returned ${res.status}, expected ${status}`)
    const data = Buffer.from(await res.arrayBuffer())
    assert(data.length, `Empty file at ${path}`)
    fetched.set(path, data)
  }
  return fetched.get(path)
}

try {
  const sitemap = String(await get('/sitemap.xml'))
  const css = String(await get('/style.css'))
  assert(String(await get('/robots.txt')).includes('https://coromaha.org/sitemap.xml'))
  for (const [, font] of css.matchAll(/url\(([^)]+)\)/g)) await get(font, 'style.css')
  const missing = '/not-a-page/'
  const paths = [...pages, ...posts]
  for (const path of [...paths, missing]) {
    const html = String(await get(path, '', path === missing ? 404 : 200))
    assert(!/i0\.wp\.com|wp-content|wordpress\.com|wpcomstaging|{{/i.test(html), `Leftover markup on ${path}`)
    assert(html.includes('<h1>'), `Missing heading on ${path}`)
    const main = html.match(/<main[^>]*>([\s\S]+?)<\/main>/)?.[1]
    assert(main && main.replace(/<[^>]+>/g, '').trim(), `Missing content on ${path}`)
    if (path === missing) assert(main.includes('Page not found'))
    else {
      assert(sitemap.includes(`<loc>https://coromaha.org${path}</loc>`), `Missing sitemap entry for ${path}`)
      assert(html.includes(`rel="canonical" href="https://coromaha.org${path}"`), `Wrong canonical on ${path}`)
    }
    for (const [, attr, value] of html.matchAll(/\b(href|src|srcset)="([^"]+)"/g)) {
      const url = new URL(value, 'https://coromaha.org' + path)
      if (url.host !== 'coromaha.org') {
        assert(attr === 'href' || url.hostname === 'calendar.google.com', `External asset on ${path}: ${value}`)
        continue
      }
      const data = await get(url.pathname, path)
      if (url.hash) assert(String(data).includes(`id="${url.hash.slice(1)}"`), `Broken anchor ${value} on ${path}`)
    }
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
      assert(['src="/images/', 'width="', 'height="', 'alt="'].every(s => img.includes(s)), `Invalid image on ${path}: ${img}`)
    }
    if (path === '/') {
      for (const text of ['10:30 a.m.', '3004 Belvedere Blvd.', 'https://onrealm.org/ChurchtheResurr83387/-/form/give/now',
        'https://www.youtube.com/@churchoftheresurrectionepi9446/streams']) assert(main.includes(text), `Missing on home page: ${text}`)
    }
    if (path === '/' || path === '/about-us/calendar-of-events/') {
      assert.match(main, /<iframe[^>]+src="https:\/\/calendar\.google\.com\/calendar\/embed\?src=cor\.omaha%40gmail\.com&amp;ctz=America%2FChicago"/)
    }
    if (path.startsWith('/contact/')) {
      assert(main.includes('href="mailto:cor.omaha@gmail.com?subject=Please%20add%20me%20to%20Weekly%20Announcements"'), `Missing signup on ${path}`)
      if (path === '/contact/') assert(main.includes('href="mailto:cor.omaha@gmail.com"') && main.includes('href="tel:+14024557015"'))
    }
  }
  console.log(`OK  ${pages.length} pages, ${posts.length} posts, custom 404, internal links and images`)
  console.log('OK  Realm, YouTube, Google Calendar, church email and newsletter requests by email')
} finally {
  server.close()
}
