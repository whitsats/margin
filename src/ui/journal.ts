import type { SceneDescriptor } from '../core/scene'
import { type Journal, type Stamp, stampIds, stamps } from '../core/journal'
import { get } from './index'
import { landscape, stampArt } from './stamps'
import './journal.css'

export function journalView(journal: Journal, scenes: readonly SceneDescriptor[]) {
  const chapters = get('#chapters')
  const imprints = get('#imprints')
  const detail = get('#stamp-detail')
  const pages = scenes.map(({ id, name }) => {
    const ids = stampIds.filter((stamp) => stamps[stamp][0] === id)
    const button = document.createElement('button')
    const picture = document.createElement('span')
    picture.innerHTML = landscape(id)
    const title = document.createElement('strong')
    title.textContent = name
    const marks = document.createElement('span')
    marks.className = 'chapter-marks'
    marks.setAttribute('aria-hidden', 'true')
    button.append(picture, title, marks)
    chapters.append(button)
    button.onclick = () => turnPage(id)
    return { id, name, button, marks, ids }
  })

  function inspect(id: Stamp) {
    const [, title, caption] = stamps[id]
    const drawing = document.createElement('div')
    drawing.className = 'stamp-print'
    drawing.innerHTML = stampArt(id)
    const date = document.createElement('time')
    const found = new Date(journal.dates.get(id)!)
    date.dateTime = found.toISOString()
    date.textContent = [found.getFullYear(), found.getMonth() + 1, found.getDate()]
      .map((v) => String(v).padStart(2, '0'))
      .join(' . ')
    const label = document.createElement('h3')
    label.textContent = title
    const note = document.createElement('p')
    note.textContent = caption
    detail.replaceChildren(drawing, date, label, note)
    for (const button of imprints.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.stamp === id))
    }
  }

  function turnPage(scene: string) {
    const page = pages.find((p) => p.id === scene)!
    for (const p of pages) p.button.setAttribute('aria-pressed', String(p === page))
    imprints.replaceChildren()
    let last: Stamp | undefined
    for (const id of page.ids) {
      const date = journal.dates.get(id)
      if (!date) {
        const blank = document.createElement('span')
        blank.setAttribute('aria-hidden', 'true')
        imprints.append(blank)
        continue
      }
      if (!last || date > journal.dates.get(last)!) last = id
      const button = document.createElement('button')
      button.dataset.stamp = id
      button.setAttribute('aria-label', stamps[id][1])
      button.innerHTML = stampArt(id)
      button.onclick = () => inspect(id)
      imprints.append(button)
    }
    if (last) inspect(last)
    else {
      const drawing = document.createElement('div')
      drawing.className = 'blank-page'
      drawing.innerHTML = landscape(page.id)
      const title = document.createElement('h3')
      title.textContent = page.name
      const hint = document.createElement('p')
      hint.textContent = '走近一点，试着动动手。\n有些瞬间会在这里留下印章。'
      detail.replaceChildren(drawing, title, hint)
    }
  }

  return {
    open(scene: string) {
      journal.refresh()
      get('#stamp-count').textContent = `已收录 ${journal.dates.size} / ${stampIds.length} 枚`
      get('#journal-warning').hidden = !journal.temporary
      for (const { name, ids, marks, button } of pages) {
        const count = ids.filter((id) => journal.dates.has(id)).length
        button.setAttribute('aria-label', `${name}手记，已收录 ${count} 枚，共 ${ids.length} 枚`)
        marks.replaceChildren(
          ...ids.map((id) => {
            const mark = document.createElement('i')
            if (journal.dates.has(id)) mark.className = 'inked'
            return mark
          }),
        )
      }
      turnPage(scene)
      get('#close-journal').focus({ preventScroll: true })
    },
  }
}
