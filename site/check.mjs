import { createHash } from 'node:crypto'
import './build.mjs'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'

const oldPages = [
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

const pages = ['/', '/worship/', '/get-help/', '/get-involved/', '/events/', '/about-us/']
const nginx = readFileSync('../runtime/nginx.conf', 'utf8')
const redirects = new Map()
for (const [, path, target] of nginx.matchAll(/location ~ \^(\/[-\w/]+)\?\$ \{ return 301 "([^"]+)"; \}/g)) {
  redirects.set(path, target)
}

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (redirects.has(path)) return res.writeHead(301, { Location: redirects.get(path) }).end()
  const file = 'dist' + path + (path.endsWith('/') ? 'index.html' : '')
  if (statSync(file, { throwIfNoEntry: false })?.isFile()) res.end(readFileSync(file))
  else res.writeHead(404).end(readFileSync('dist/404.html'))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
const fetched = new Map()
async function get(path, from = '', status = 200) {
  if (!fetched.has(path)) {
    const res = await fetch(origin + path, { redirect: 'manual' })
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
  // A returning visitor must not get new pages with yesterday's stylesheet.
  const version = createHash('sha256').update(css).digest('hex').slice(0, 10)
  assert(String(await get('/')).includes(`href="/style.css?v=${version}"`), 'Home page does not link the current stylesheet version')
  assert(String(await get('/robots.txt')).includes('https://coromaha.org/sitemap.xml'))
  for (const [, font] of css.matchAll(/url\(([^)]+)\)/g)) await get(font, 'style.css')
  const missing = '/not-a-page/'
  for (const path of [...oldPages, ...posts]) {
    if (pages.includes(path)) continue
    const res = await fetch(origin + path, { redirect: 'manual' })
    assert.equal(res.status, 301, `Missing permanent redirect for ${path}`)
    const target = new URL(res.headers.get('location'), origin)
    assert.equal(target.origin, origin)
    assert(pages.includes(target.pathname))
    const html = String(await get(target.pathname, path))
    if (posts.includes(path)) assert.equal(target.pathname, '/events/')
    else assert(target.hash && html.includes(`id="${target.hash.slice(1)}"`), `Missing section for ${path}`)
  }
  for (const path of [...pages, missing]) {
    const html = String(await get(path, '', path === missing ? 404 : 200))
    assert(!/\bwp\.com|wp-content|wordpress\.|wpcomstaging|hayoo\.com|potlock|{{/i.test(html), `Leftover markup on ${path}`)
    assert(/<h1\b/.test(html), `Missing heading on ${path}`)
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
        assert(attr === 'href' || ['calendar.google.com', 'www.google.com'].includes(url.hostname), `External asset on ${path}: ${value}`)
        continue
      }
      const data = await get(url.pathname, path)
      if (url.hash) assert(String(data).includes(`id="${url.hash.slice(1)}"`), `Broken anchor ${value} on ${path}`)
    }
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
      assert(['src="/images/', 'width="', 'height="', 'alt="'].every(s => img.includes(s)), `Invalid image on ${path}: ${img}`)
    }
    const call = 'href="tel:+14024557015"'
    assert(html.includes(call) && html.includes('href="mailto:cor.omaha@gmail.com"'))
    assert(html.includes('href="https://onrealm.org/ChurchtheResurr83387/-/form/give/now">Give</a>'))
    assert(html.includes("counter.dataset.goatcounter = 'https://reporting.coromaha.org/count'"), `Missing visit counter on ${path}`)
    if (path === '/') {
      const desk = main.split('<div class="doors">')[0]
      const text = desk.replace(/<[^>]+>/g, '')
      for (const fact of ['We are a culturally diverse family united in God’s Love!', 'Sunday worship 10:30 a.m.',
        '3004 Belvedere Blvd., Omaha, NE 68111']) assert(text.includes(fact), `Missing on home page: ${fact}`)
      for (const [href, label] of [['https://www.google.com/maps/dir/', 'Directions'],
        ['https://www.youtube.com/@churchoftheresurrectionepi9446/streams', 'Watch Online'], ['/get-help/', 'Food Pantry and Help']]) {
        assert([...desk.matchAll(/<a class="button[^"]*" href="([^"]+)">([\s\S]*?)<\/a>/g)]
          .some(([, url, body]) => url.startsWith(href) && body.endsWith(label)), `Missing button: ${label}`)
      }
    }
    if (path === '/get-help/') {
      assert(main.includes(call + '>Call to confirm before you travel.</a>'))
      assert(main.includes('Walk-in Pantry') && main.includes('Drive-Up Food Pantry'))
    }
    const calendars = main.match(/<iframe[^>]+calendar\.google\.com[^>]+>/g) ?? []
    assert.equal(calendars.length, Number(['/events/', '/get-help/'].includes(path)))
    for (const frame of calendars) {
      assert(frame.includes('loading="lazy"') && frame.includes('src="https://calendar.google.com/calendar/embed?src=cor.omaha%40gmail.com&amp;ctz=America%2FChicago&amp;mode=AGENDA'))
      const [before, after] = main.split(frame)
      const fallback = 'Calendar not showing? Call (402) 455-7015'
      assert(before.includes(fallback) && after.includes(call + '>' + fallback) && after.includes('Open the calendar</a>'))
    }
    if (path === '/worship/') assert(main.includes('src="https://www.google.com/maps?') && main.includes('>Directions</a>'))
    if (path === '/about-us/') assert.equal(main.match(/<div class="people">([\s\S]+?)<\/div>/)[1].match(/<img /g).length, 9)
    if (path === '/' || path === '/get-involved/') assert(main.includes('href="mailto:cor.omaha@gmail.com?subject=Please%20add%20me%20to%20Weekly%20Announcements&amp;body='))
  }
  console.log(`OK  ${pages.length} pages, ${oldPages.length + posts.length} old addresses, custom 404, internal links and images`)
  console.log('OK  Realm, YouTube, Google Calendar and phone fallback, map, newsletter by email')
} finally {
  server.close()
}
