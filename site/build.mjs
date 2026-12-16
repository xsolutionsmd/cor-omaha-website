import { cpSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import menu from './menu.json' with { type: 'json' }

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = name => readFileSync(name, 'utf8').trim()
const base = 'https://coromaha.org'
const layout = read('layout.html')
const shared = {
  donate: 'https://onrealm.org/ChurchtheResurr83387/-/form/give/now',
  youtube: 'https://www.youtube.com/@churchoftheresurrectionepi9446/streams',
  directions: 'https://www.google.com/maps/dir/?api=1&amp;destination=3004+Belvedere+Blvd+Omaha+NE+68111',
  newsletter: read('newsletter.html'),
  calendar: `<div class="calendar">
    <iframe title="Church of the Resurrection calendar" loading="lazy" width="1000" height="600"
      src="https://calendar.google.com/calendar/embed?src=cor.omaha%40gmail.com&amp;ctz=America%2FChicago"
      sandbox="allow-scripts allow-same-origin allow-popups"></iframe>
  </div>`
}

function fill(template, values) {
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!(key in values)) throw Error('Unknown layout field ' + key)
    return values[key]
  })
}

function link(item, path) {
  return `<a href="${item.path}"${path === item.path ? ' aria-current="page"' : ''}>${item.title}</a>`
}

function navigation(path) {
  return menu.map(item => !item.children ? link(item, path) :
    `<div>${link(item, path)}
      <details name="section">
        <summary aria-label="More in ${item.title}"></summary>
        <div>${item.children.map(child => link(child, path)).join('\n')}</div>
      </details>
    </div>`).join('\n')
}

const sections = menu.filter(item => item.children)
sections.push({ title: 'Contact', path: '/contact/', children: [
  { title: 'Newsletter Signup', path: '/contact/newsletter-signup/' }
] })

function article(path, title, body) {
  const section = sections.find(s => s.path === path || s.children.some(c => c.path === path))
    ?? sections.find(s => path.startsWith(s.path) || (path.startsWith('/2023/') && s.path === '/about-us/'))
  const links = section ? [section, ...section.children] : menu
  const label = path.startsWith('/2023/') ? 'CoR News' : section && section.title !== title ? section.title : 'Church of the Resurrection'
  return `<div class="page-title dark">
      <div class="wrap"><p class="label">${label}</p><h1>${title}</h1></div>
    </div>
    <div class="wrap reading">
      <article>${body}</article>
      <nav aria-label="In this section"><p class="label">In this section</p>
        ${links.map(item => link(item, path)).join('\n')}
      </nav>
    </div>
    <nav class="closing dark" aria-label="Join us">
      <a class="arrow" href="/contact/">Plan your visit</a>
      <a class="arrow" href="${shared.donate}">Give</a>
      <a class="arrow" href="/what-we-do/">Get Involved</a>
    </nav>`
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
  const summary = body.match(/<p>(.*?)<\/p>/)?.[1]?.replaceAll('<br>', ' ').replace(/<[^>]*>/g, '').replaceAll('"', '&quot;')
  const description = home ? 'We are a culturally diverse family united in God’s Love! Sunday worship at 10:30 a.m. at 3004 Belvedere Blvd., Omaha, and on YouTube Live.'
    : summary?.length >= 40 && summary.length <= 180 ? summary : `${heading} at Church of the Resurrection Episcopal Church in North Omaha, Nebraska. 3004 Belvedere Blvd., Omaha, NE 68111.`
  const page = fill(layout, { ...shared, title, description, url, type: path.startsWith('/2023/') ? 'article' : 'website',
    navigation: navigation(path), content: fill(home ? body : article(path, heading, body), shared) })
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
