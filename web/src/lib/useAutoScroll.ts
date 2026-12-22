import { useEffect, useState } from "react"

const PIXELS_PER_SECOND = 4

// Scrolls the page down on its own while playing, and stops at the end. Scrolling by hand meanwhile just moves the starting point.
export const useAutoScroll = (speed: number) => {
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let position = window.scrollY
    let last: number | null = null
    let frame = requestAnimationFrame(function step(now) {
      const elapsed = last === null ? 0 : Math.min(now - last, 100)
      last = now
      // The browser may round the position: only a larger gap is someone scrolling.
      if (Math.abs(window.scrollY - position) > 2) position = window.scrollY
      position += (elapsed / 1000) * speed * PIXELS_PER_SECOND
      window.scrollTo(0, position)
      const end = document.documentElement.scrollHeight - window.innerHeight
      if (position >= end) setPlaying(false)
      else frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, speed])

  return { playing, toggle: () => setPlaying((value) => !value) }
}
