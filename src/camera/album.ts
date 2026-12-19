import { PhotoRoll, timestamp, type Photo } from './roll'
import { albumView, element } from './view'

export class Album {
  private readonly root = albumView()
  private readonly drawer = element(this.root, '.film-drawer')
  private readonly grid = element(this.root, '.film-grid')
  private readonly preview = element(this.root, '.film-preview')
  private readonly image = element<HTMLImageElement>(this.preview, 'img')
  private readonly confirm = element(this.root, '.film-confirm')
  private readonly thumbnails: string[] = []
  private current?: Photo
  private busy = false

  constructor(
    private roll: PhotoRoll,
    close: () => void,
    private notify: (message: string) => void,
  ) {
    document.body.append(this.root)
    this.root.onclick = (event) => {
      if (event.target === this.root) close()
      if (event.target === this.confirm) this.askDelete(false)
    }
    const actions: Record<string, () => void> = {
      close,
      back: () => this.back(),
      prev: () => this.move(-1),
      next: () => this.move(1),
      download: () => this.download(),
      delete: () => this.askDelete(true),
      cancel: () => this.askDelete(false),
      remove: () => void this.remove(),
    }
    for (const button of this.root.querySelectorAll('button')) {
      button.onclick = actions[button.dataset.action!]
    }
    this.root.onkeydown = (event) => {
      if (event.key === 'Tab') {
        const buttons = [...this.root.querySelectorAll('button')].filter(
          (b) => b.offsetWidth && !b.disabled && !b.closest('[inert]'),
        )
        const first = buttons[0],
          last = buttons.at(-1)
        if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
          event.preventDefault()
          const next = event.shiftKey ? last : first
          next?.focus()
        }
      }
      if (this.current && this.confirm.hidden) {
        if (event.key === 'ArrowLeft') this.move(-1)
        if (event.key === 'ArrowRight') this.move(1)
      }
    }
  }

  setOpen(open: boolean) {
    this.root.hidden = !open
    if (open) {
      element(this.drawer, 'button').focus()
      this.grid.scrollTop = 0
      void this.roll.load().then(() => this.refresh())
    } else {
      this.back()
      this.clearGrid()
    }
  }

  handleEscape(): boolean {
    if (this.root.hidden || !this.current) return false
    if (!this.confirm.hidden) this.askDelete(false)
    else this.back()
    return true
  }

  private clearGrid() {
    this.grid.replaceChildren()
    for (const url of this.thumbnails) URL.revokeObjectURL(url)
    this.thumbnails.length = 0
  }

  refresh() {
    if (this.root.hidden) return
    const { photos, volatile } = this.roll
    const scroll = this.grid.scrollTop
    this.clearGrid()
    element(this.root, '.film-count').textContent = `${photos.length} 张`
    element(this.root, '.film-empty').hidden = !!photos.length
    this.grid.hidden = !photos.length
    const storage = element(this.root, '.film-storage')
    storage.classList.toggle('film-warning', volatile)
    storage.textContent = volatile
      ? '浏览器存储受限，请在离开前下载标为「临时」的照片。'
      : '照片仅保存在当前浏览器中。'

    let previousDay = ''
    for (const photo of photos) {
      const { day, clock } = timestamp(photo.time)
      if (day !== previousDay) {
        const heading = document.createElement('h3')
        heading.textContent = previousDay = day
        this.grid.append(heading)
      }
      const card = document.createElement('button')
      const image = document.createElement('img')
      image.alt = day + ' ' + clock
      image.loading = 'lazy'
      image.src = URL.createObjectURL(photo.thumb)
      this.thumbnails.push(image.src)
      card.append(image)
      if (photo.temporary) {
        const tag = document.createElement('span')
        tag.textContent = '临时'
        card.append(tag)
      }
      card.onclick = () => this.show(photo)
      this.grid.append(card)
    }
    this.grid.scrollTop = scroll
  }

  private show(photo: Photo) {
    if (this.current) URL.revokeObjectURL(this.image.src)
    this.current = photo
    this.drawer.inert = true
    this.preview.hidden = false
    const { day, clock } = timestamp(photo.time)
    element(this.preview, '.film-time').textContent = day + '　' + clock
    const place = photo.scene ? `${photo.scene}　` : ''
    element(this.preview, '.film-meta').textContent = `${place}${photo.filter}　${photo.mm} mm`
    this.image.src = URL.createObjectURL(photo.image)
    for (const button of this.preview.querySelectorAll<HTMLButtonElement>('.film-photo button')) {
      button.disabled = this.roll.photos.length < 2
    }
    if (!this.preview.contains(document.activeElement)) element(this.preview, 'button').focus()
  }

  private move(by: number) {
    const { photos } = this.roll
    if (!this.current || photos.length < 2) return
    this.show(photos[(photos.indexOf(this.current) + by + photos.length) % photos.length])
  }

  private back() {
    if (!this.current) return
    this.confirm.hidden = this.preview.hidden = true
    this.drawer.inert = this.preview.inert = false
    URL.revokeObjectURL(this.image.src)
    this.image.removeAttribute('src')
    const card = this.grid.querySelectorAll('button')[this.roll.photos.indexOf(this.current)]
    this.current = undefined
    if (!this.root.hidden) (card ?? element(this.drawer, 'button')).focus({ preventScroll: true })
  }

  private download() {
    if (!this.current) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(this.current.image)
    link.download = timestamp(this.current.time).filename
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
  }

  private askDelete(ask: boolean) {
    if (this.busy) return
    this.preview.inert = ask
    this.confirm.hidden = !ask
    element(this.root, ask ? '[data-action="cancel"]' : '[data-action="delete"]').focus()
  }

  private async remove() {
    const photo = this.current
    if (!photo || this.busy) return
    this.busy = true
    try {
      await this.roll.remove(photo)
      this.refresh()
      if (this.current === photo) this.back()
    } catch {
      this.notify('未能删除这张照片，请重试')
    } finally {
      this.busy = false
    }
  }
}
