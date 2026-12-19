export interface Photo {
  time: number
  filter: string
  mm: number
  scene?: string
  image: Blob
  thumb: Blob
  temporary?: boolean
}

export function timestamp(time: number) {
  const date = new Date(time)
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())]
  const clock = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad)
  return {
    day: day.join(' / '),
    clock: clock.join(':'),
    filename: `margin-${day.join('')}-${clock.join('')}.png`,
  }
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('margin-film', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('photos', { keyPath: 'time' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = req.onblocked = () => reject(new Error('无法打开相册'))
  })
}

// A successful request can still be rolled back, for example by a quota limit.
function transact<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('photos', mode)
    const req = operation(tx.objectStore('photos'))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}

export class PhotoRoll {
  readonly photos: Photo[] = []
  private db?: IDBDatabase
  private ready?: Promise<void>

  load() {
    return (this.ready ??= this.read())
  }

  private async read() {
    try {
      const db = await openDatabase()
      const photos = await transact<Photo[]>(db, 'readonly', (store) => store.getAll())
      this.photos.push(...photos.reverse())
      this.db = db
    } catch {
      // A private or restricted browser may still let the user download this session.
    }
  }

  async add(photo: Photo) {
    await this.load()
    if (this.db) {
      try {
        await transact(this.db, 'readwrite', (store) => store.add(photo))
      } catch {
        photo.temporary = true
      }
    } else {
      photo.temporary = true
    }
    this.photos.unshift(photo)
  }

  async remove(photo: Photo) {
    if (!photo.temporary && this.db) {
      await transact(this.db, 'readwrite', (store) => store.delete(photo.time))
    }
    const index = this.photos.indexOf(photo)
    if (index !== -1) this.photos.splice(index, 1)
  }

  get volatile() {
    return !this.db || this.photos.some((photo) => photo.temporary)
  }
}
