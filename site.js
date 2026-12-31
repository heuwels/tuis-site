{
  const root = document.documentElement
  const all = (selector, from = document) => [...from.querySelectorAll(selector)]

  // ---- Light and dark
  const toggle = document.querySelector('.theme-toggle')
  const mark = () => toggle.setAttribute('aria-pressed', root.dataset.theme === 'dark')
  const flip = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', root.dataset.theme)
    mark()
    dispatchEvent(new Event('themechange'))
  }
  mark()
  toggle.addEventListener('click', flip)
  // The sun and the moon in the picture change the theme too.
  document.querySelector('.sky-light')?.addEventListener('click', flip)

  // ---- Copy buttons
  for (const button of all('[data-copy]')) {
    button.addEventListener('click', async () => {
      const source = document.getElementById(button.dataset.copy)
      try {
        await navigator.clipboard.writeText(source.textContent)
        button.textContent = 'Copied'
      } catch {
        getSelection().selectAllChildren(source)
        button.textContent = 'Press Ctrl+C or ⌘C'
      }
      setTimeout(() => { button.textContent = 'Copy' }, 2500)
    })
  }

  // ---- The rooms of the house
  const views = all('.view')
  if (views.length) {
    const tabs = document.querySelector('.tabs')
    const rooms = all('.room')
    const small = matchMedia('(max-width: 600px)')

    // Put one picture of a room in the large frame.
    const pick = (view, thumb) => {
      const shot = view.querySelector('.shot')
      const from = thumb.querySelector('img')
      const img = shot.querySelector('img')
      shot.href = thumb.href
      shot.className = `shot ${thumb.className}`
      img.src = from.getAttribute('src')
      img.alt = from.alt
      view.querySelector('figcaption').textContent = from.alt
      for (const other of all('.thumbs a', view)) other.toggleAttribute('aria-current', other === thumb)
    }

    const show = (key) => {
      const view = document.getElementById(key)
      for (const other of views) other.classList.toggle('on', other === view)
      for (const room of rooms) room.classList.toggle('on', room.dataset.k === key)
      for (const tab of tabs.children) {
        const on = tab.hash === `#${key}`
        tab.toggleAttribute('aria-current', on)
        // Scroll only the row of tabs, not the page.
        if (on) tabs.scrollTo({ left: tab.offsetLeft - tabs.offsetLeft - 20 })
      }
    }

    for (const view of views) {
      const thumbs = all('.thumbs a', view)
      for (const thumb of thumbs) {
        thumb.addEventListener('click', (event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return
          event.preventDefault()
          pick(view, thumb)
        })
      }
      // On a phone, start with the picture of the phone.
      const first = (small.matches && thumbs.find((t) => t.classList.contains('phone'))) || thumbs[0]
      if (first) pick(view, first)
      view.querySelector('.shot').addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        zoom(view)
      })
    }

    // The Home room has the same screen in light and dark. Show the one that fits the theme.
    const [light, dark] = ['01-dashboard.png', '01-dashboard-dark.png'].map((f) => document.querySelector(`#home .thumbs a[href$="/${f}"]`))
    const match = () => {
      const [from, to] = root.dataset.theme === 'dark' ? [light, dark] : [dark, light]
      if (from.hasAttribute('aria-current')) pick(document.getElementById('home'), to)
    }
    match()
    addEventListener('themechange', match)

    const open = (key) => {
      show(key)
      history.replaceState(null, '', `#${key}`)
    }
    for (const tab of tabs.children) {
      tab.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        open(tab.hash.slice(1))
      })
    }
    for (const room of rooms) {
      const key = room.dataset.k
      room.setAttribute('role', 'button')
      room.setAttribute('tabindex', '0')
      room.setAttribute('aria-label', document.querySelector(`#${key} h2`).textContent)
      const go = () => { open(key); tabs.scrollIntoView({ block: 'start' }) }
      room.addEventListener('click', go)
      room.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        go()
      })
    }

    const fromHash = () => views.some((v) => `#${v.id}` === location.hash) && location.hash.slice(1)
    const linked = fromHash()
    show(linked || 'home')
    if (linked) tabs.scrollIntoView({ block: 'start' })
    // The fonts change the width of the tabs.
    document.fonts.ready.then(() => show(document.querySelector('.view.on').id))
    addEventListener('hashchange', () => { const key = fromHash(); if (key) show(key) })

    // ---- A picture at full size, over the page
    function zoom(view) {
      const thumbs = all('.thumbs a', view)
      const dialog = document.createElement('dialog')
      dialog.className = 'zoom'
      const bar = document.createElement('div')
      bar.className = 'zoom-bar'
      const text = document.createElement('p')
      const img = document.createElement('img')
      const button = (label, run) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = label
        b.addEventListener('click', run)
        return b
      }
      const draw = () => {
        const shot = view.querySelector('.shot')
        img.src = shot.href
        img.className = shot.classList.contains('phone') ? 'phone' : ''
        img.alt = text.textContent = shot.querySelector('img').alt
        dialog.setAttribute('aria-label', img.alt)
        dialog.scrollTop = 0
      }
      const step = (by) => {
        if (thumbs.length < 2) return
        const now = thumbs.findIndex((t) => t.hasAttribute('aria-current'))
        pick(view, thumbs[(now + by + thumbs.length) % thumbs.length])
        draw()
      }
      bar.append(text)
      if (thumbs.length > 1) bar.append(button('Back', () => step(-1)), button('Next', () => step(1)))
      bar.append(button('Close', () => dialog.close()))
      dialog.append(bar, img)
      dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target === img) dialog.close() })
      dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') step(-1)
        if (event.key === 'ArrowRight') step(1)
      })
      dialog.addEventListener('close', () => dialog.remove())
      draw()
      document.body.append(dialog)
      dialog.showModal()
    }
  }
}
