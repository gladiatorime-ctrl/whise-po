import { useEffect, useState } from 'react'

// Новогоднее оформление (снег, Санта) можно отключить в настройках.
const DECOR_KEY = 'nalichie.decor'
const DECOR_EVENT = 'decor-changed'

export function decorEnabled(): boolean {
  try {
    return localStorage.getItem(DECOR_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setDecorEnabled(on: boolean) {
  try {
    if (on) localStorage.removeItem(DECOR_KEY)
    else localStorage.setItem(DECOR_KEY, 'off')
  } catch {
    /* хранилище недоступно */
  }
  window.dispatchEvent(new Event(DECOR_EVENT))
}

export function useDecorEnabled(): boolean {
  const [on, setOn] = useState(decorEnabled)
  useEffect(() => {
    const f = () => setOn(decorEnabled())
    window.addEventListener(DECOR_EVENT, f)
    return () => window.removeEventListener(DECOR_EVENT, f)
  }, [])
  return on
}
