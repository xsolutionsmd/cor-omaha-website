import { createHash } from 'node:crypto'
import { cpSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import menu from './menu.json' with { type: 'json' }

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = name => readFileSync(name, 'utf8').trim()
const base = 'https://coromaha.org'
const layout = read('layout.html')
const calendar = 'https://calendar.google.com/calendar/embed?src=cor.omaha%40gmail.com&amp;ctz=America%2FChicago&amp;mode=AGENDA&amp;showTitle=0&amp;showPrint=0&amp;showTabs=0&amp;showCalendars=0&amp;showTz=0'
const fallback = 'Calendar not showing? Call (402) 455-7015'
// Browsers keep the stylesheet for a day, so its address changes whenever its content does.
const style = createHash('sha256').update(readFileSync('style.css')).digest('hex').slice(0, 10)
const shared = {
  donate: 'https://onrealm.org/ChurchtheResurr83387/-/form/give/now',
  youtube: 'https://www.youtube.com/@churchoftheresurrectionepi9446/streams',
  directions: 'https://www.google.com/maps/dir/?api=1&amp;destination=3004+Belvedere+Blvd+Omaha+NE+68111',
  newsletter: read('newsletter.html'),
  confirm: '<a class="confirm" href="tel:+14024557015">Call to confirm before you travel.</a>',
  calendar: `<div class="calendar">
    <p aria-hidden="true">${fallback}</p>
    <iframe title="Church of the Resurrection calendar" loading="lazy" height="520"
      src="${calendar}" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>
  </div>
  <div class="fallback">
    <a href="tel:+14024557015">${fallback}</a>
    <a href="${calendar}">Open the calendar</a>
  </div>`
}

function fill(template, values) {
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!(key in values)) throw Error('Unknown layout field ' + key)
    return values[key]
  })
}

function navigation(path) {
  const links = menu.map(item =>
    `<a href="${item.path}"${path === item.path ? ' aria-current="page"' : ''}>${item.title}</a>`)
  links.push(`<a class="button" href="${shared.donate}">Give</a>`)
  return links.join('\n')
}

function article(title, body) {
  const links = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)]
    .map(([, id, label]) => `<a href="#${id}">${label}</a>`)
  if (body.includes('id="newsletter"')) links.push('<a href="#newsletter">Weekly email</a>')
  return `<div class="dark page-title"><h1 class="reading">${title}</h1></div>
    <article class="reading">
      ${links.length ? `<nav aria-label="On this page">${links.join('\n')}</nav>` : ''}
      ${body}
    </article>`
}

rmSync('dist', { recursive: true, force: true })
for (const path of ['images', 'fonts', 'style.css']) cpSync(path, 'dist/' + path, { recursive: true })
const urls = []
for (const file of globSync('**/*.html', { cwd: 'pages' }).sort()) {
  const path = '/' + file.replace(/index\.html$/, '')
  const source = read('pages/' + file)
  const [, heading, body] = source.match(/^<title>(.+)<\/title>\s+([\s\S]+)$/)
  const home = path === '/'
  const url = base + path
  const title = home ? 'Church of the Resurrection | Episcopal Church in Omaha' : heading + ' | Church of the Resurrection, Omaha'
  const description = home ? 'We are a culturally diverse family united in God’s Love! Sunday worship at 10:30 a.m. at 3004 Belvedere Blvd., Omaha, and on YouTube Live.'
    : `${heading} at Church of the Resurrection Episcopal Church in North Omaha, Nebraska. 3004 Belvedere Blvd., Omaha, NE 68111.`
  const content = fill(body, shared)
  const page = fill(layout, { ...shared, style, title, description, url,
    navigation: navigation(path), content: home ? content : article(heading, content) })
  mkdirSync(dirname('dist/' + file), { recursive: true })
  writeFileSync('dist/' + file, page + '\n')
  if (file !== '404.html') urls.push(`  <url><loc>${url}</loc></url>`)
}
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`)
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`)
