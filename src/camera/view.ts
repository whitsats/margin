const paths = {
  frames: 'M3 4h18v16H3z M3 8h18 M3 16h18 M8 4v4 M16 4v4 M8 16v4 M16 16v4',
  gallery: 'M3 5h18v14H3z M3 16l5-5 5 5 3-3 5 5 M17 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  shutter: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  close: 'M5 5l14 14M19 5L5 19',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  delete: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 9v9 M14 9v9',
  download: 'M12 3v12 M6 9l6 6 6-6 M4 16v4h16v-4',
  plus: 'M4 12h16 M12 4v16',
  minus: 'M4 12h16',
}

function icon(name: keyof typeof paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

export function element<T extends HTMLElement = HTMLElement>(parent: Element, selector: string) {
  return parent.querySelector<T>(selector)!
}

export function viewfinder() {
  const view = document.createElement('div')
  view.className = 'film-view'
  view.hidden = true
  view.innerHTML = `
    <div class="film-frame"><i></i><i></i><i></i><i></i></div>
    <div class="film-top">
      <button data-key="Q" aria-label="切换滤镜"><kbd>Q</kbd>${icon('frames')}<span aria-live="polite"></span></button>
      <button data-key="P"><kbd>P</kbd>${icon('gallery')}相册</button>
    </div>
    <div class="film-bottom">
      <button data-key="-" aria-label="拉远">${icon('minus')}</button>
      <div class="film-focal"><div class="film-ticks"></div><span>滚轮变焦</span><output></output></div>
      <button data-key="+" aria-label="拉近">${icon('plus')}</button>
      <button data-key="F"><kbd>F</kbd>${icon('shutter')}拍摄</button>
      <button data-key="C"><kbd>C</kbd>${icon('close')}退出</button>
    </div>`
  return view
}

export function albumView() {
  const view = document.createElement('section')
  view.className = 'film-album'
  view.hidden = true
  view.setAttribute('role', 'dialog')
  view.setAttribute('aria-modal', 'true')
  view.setAttribute('aria-label', '相册')
  view.innerHTML = `
    <div class="film-drawer">
      <div class="film-heading">
        <h2>相册</h2><span class="film-count"></span>
        <button aria-label="关闭相册" data-action="close">${icon('close')}</button>
      </div>
      <div class="film-empty" hidden>
        <svg viewBox="0 0 128 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
          <path opacity=".5" d="M33 81 15 78 25 14 64 20"/>
          <g transform="rotate(-7 72 50)">
            <path d="M34 16h78v68H34z M40 22h66v48H40z"/>
            <circle cx="88" cy="37" r="7"/>
            <path d="m40 56 14-9 14 8 8-4 15 9h15 M40 60h31 m-9 4h20 m11 0h5 M52 35q4-1 6 3 2-4 6-3"/>
          </g>
        </svg>
        <h3>相册还是空的</h3>
        <p>在相机里按下快门，照片会出现在这里。</p>
      </div>
      <div class="film-grid"></div>
      <p class="film-storage"></p>
    </div>
    <div class="film-preview" hidden>
      <div class="film-heading">
        <span class="film-time"></span>
        <button aria-label="关闭预览" data-action="back">${icon('close')}</button>
      </div>
      <div class="film-photo">
        <button data-action="prev" aria-label="上一张">${icon('left')}</button>
        <img alt="胶片照片">
        <button data-action="next" aria-label="下一张">${icon('right')}</button>
      </div>
      <div class="film-actions">
        <span class="film-meta"></span>
        <button data-action="delete">${icon('delete')}删除</button>
        <button data-action="download">${icon('download')}下载 PNG</button>
      </div>
    </div>
    <div class="film-confirm" role="alertdialog" aria-label="删除照片" hidden>
      <div>
        <h3>删除这张照片？</h3>
        <p>删除后无法恢复。</p>
        <button data-action="cancel">取消</button>
        <button data-action="remove">删除</button>
      </div>
    </div>`
  return view
}
