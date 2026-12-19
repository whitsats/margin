import { Album } from './album'
import { expose, filters, makeGrain } from './optics'
import { PhotoRoll, type Photo } from './roll'
import { element, viewfinder } from './view'
import './camera.css'

export type FilmKey = 'Q' | 'P' | 'F' | 'C' | '+' | '-'

export class FilmCamera {
  private readonly roll = new PhotoRoll()
  private readonly album: Album
  private readonly view = viewfinder()
  private readonly flash = document.createElement('div')
  private readonly grain = makeGrain()
  private active = false
  private albumOpen = false
  private exposing = false
  private filterIndex = 0
  private focal = 18
  private sceneName = ''

  constructor(
    private canvas: HTMLCanvasElement,
    private notify: (message: string) => void,
    closeAlbum: () => void,
    onKey?: (key: FilmKey) => void,
  ) {
    this.flash.className = 'film-flash'
    this.view.style.setProperty('--grain', `url(${this.grain.toDataURL()})`)
    for (const button of this.view.querySelectorAll('button')) {
      button.tabIndex = -1
      button.onpointerdown = (event) => event.stopPropagation()
      button.onclick = (event) => {
        event.stopPropagation()
        onKey?.(button.dataset.key as FilmKey)
      }
    }
    document.body.append(this.view, this.flash)
    this.album = new Album(this.roll, closeAlbum, notify)
    this.setFov(67)
  }

  setActive(active: boolean) {
    this.active = active
    this.refreshView()
  }

  setSceneName(name: string) {
    this.sceneName = name
  }

  setFov(fov: number) {
    // Three uses vertical FOV. A 35 mm full-frame negative is 24 mm high.
    this.focal = Math.round(12 / Math.tan((fov * Math.PI) / 360))
    element(this.view, 'output').textContent = this.focal + ' mm'
    const zoom = Math.max(0, Math.min(1, (78 - fov) / 54))
    this.view.style.setProperty('--zoom', zoom * 100 + '%')
  }

  nextFilter() {
    this.filterIndex = (this.filterIndex + 1) % filters.length
    this.refreshView()
  }

  private refreshView() {
    const filter = filters[this.filterIndex]
    this.view.hidden = !this.active || this.albumOpen
    this.canvas.style.filter = this.view.hidden ? '' : filter.css
    this.view.style.setProperty('--tint', filter.tint)
    element(this.view, '.film-top span').textContent = filter.name
  }

  async capture(): Promise<void> {
    if (this.exposing || this.view.hidden) return
    this.exposing = true
    const time = Date.now()
    const filter = filters[this.filterIndex]
    const mm = this.focal
    try {
      const photo = expose(this.canvas, filter, this.grain)
      const opacity = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.13 : 0.7
      this.flash.animate([{ opacity }, { opacity: 0 }], { duration: 145, easing: 'ease-out' })
      const record: Photo = {
        time,
        filter: filter.name,
        mm,
        ...(this.sceneName ? { scene: this.sceneName } : {}),
        ...(await photo),
      }
      await this.roll.add(record)
      this.album.refresh()
      this.notify(record.temporary ? '照片仅本次可用，请及时下载' : '已存入相册')
    } catch {
      this.notify('照片未能保存，请再试一次')
    } finally {
      this.exposing = false
    }
  }

  setAlbum(open: boolean) {
    this.albumOpen = open
    this.refreshView()
    this.album.setOpen(open)
  }

  handleEscape(): boolean {
    return this.album.handleEscape()
  }
}
