"use client"

import { useEffect, useRef } from "react"

import styles from "./Snow.module.css"

// CSS pixels per snow pixel. The canvas is drawn at 1/PIXEL resolution and
// scaled back up with nearest-neighbor, so every flake lands on the grid.
// This only sets flake size; density, speed, and sway are in CSS pixels.
const PIXEL = 2
// One flake per this many square CSS pixels of viewport.
const AREA_PER_FLAKE = 10800
const MAX_DT = 0.1

// Flake sprites, drawn centered on the flake's position.
function sprite(rows: string[]) {
  const r = (rows.length - 1) / 2
  const cells: [number, number][] = []
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === "#") cells.push([x - r, y - r])
    })
  )
  return { cells, r }
}

type Sprite = ReturnType<typeof sprite>

// prettier-ignore
const PLUS = sprite([
  ".#.",
  "###",
  ".#."
])
// prettier-ignore
const CROSS = sprite([
  "#.#",
  ".#.",
  "#.#"
])
// prettier-ignore
const STAR = sprite([
  "..#..",
  "#.#.#",
  ".###.",
  "#.#.#",
  "..#.."
])

type Flake = {
  x: number
  y: number
  sprite: Sprite
  speed: number
  alpha: number
  swayPhase: number
  swaySpeed: number
  swayAmount: number
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}

function createFlake(cols: number, y: number): Flake {
  // Two layers: small, slow, faint flakes in the back; bigger, faster ones up front.
  const near = Math.random() < 0.3
  return {
    x: rand(0, cols),
    y,
    sprite: near ? pick([PLUS, CROSS, STAR, STAR]) : pick([PLUS, CROSS]),
    // In grid cells per second, converted from CSS pixels.
    speed: (near ? rand(36, 54) : rand(15, 27)) / PIXEL,
    alpha: near ? rand(0.6, 0.9) : rand(0.2, 0.4),
    swayPhase: rand(0, Math.PI * 2),
    swaySpeed: rand(0.4, 1.2),
    swayAmount: (near ? rand(3, 9) : rand(1.5, 4.5)) / PIXEL
  }
}

export function Snow() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let cols = 0
    let rows = 0
    const flakes: Flake[] = []
    let color = ""
    let frame = 0
    let last = 0

    function readColor() {
      color = getComputedStyle(canvas!).color
    }

    function resize() {
      const nextCols = Math.ceil(window.innerWidth / PIXEL)
      const nextRows = Math.ceil(window.innerHeight / PIXEL)
      canvas!.width = nextCols
      canvas!.height = nextRows
      canvas!.style.width = `${nextCols * PIXEL}px`
      canvas!.style.height = `${nextRows * PIXEL}px`

      // Keep existing flakes where they are (proportionally), and top up or
      // trim to match the new area.
      if (cols && rows) {
        for (const f of flakes) {
          f.x *= nextCols / cols
          f.y *= nextRows / rows
        }
      }
      const target = Math.round(
        (window.innerWidth * window.innerHeight) / AREA_PER_FLAKE
      )
      while (flakes.length < target)
        flakes.push(createFlake(nextCols, rand(0, nextRows)))
      flakes.length = target

      cols = nextCols
      rows = nextRows
    }

    function tick(now: number) {
      const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0
      last = now

      ctx!.clearRect(0, 0, cols, rows)
      ctx!.fillStyle = color

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.speed * dt
        f.swayPhase += f.swaySpeed * dt
        if (f.y - f.sprite.r >= rows) {
          const next = createFlake(cols, 0)
          next.y = -next.sprite.r - 1
          flakes[i] = next
          continue
        }
        const x = Math.round(f.x + Math.sin(f.swayPhase) * f.swayAmount)
        const y = Math.round(f.y)
        ctx!.globalAlpha = f.alpha
        for (const [dx, dy] of f.sprite.cells)
          ctx!.fillRect((((x + dx) % cols) + cols) % cols, y + dy, 1, 1)
      }

      frame = requestAnimationFrame(tick)
    }

    function start() {
      if (frame) return
      last = 0
      frame = requestAnimationFrame(tick)
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      ctx!.clearRect(0, 0, cols, rows)
    }

    const motion = window.matchMedia(REDUCED_MOTION)
    function onMotionChange() {
      if (motion.matches) stop()
      else start()
    }

    // The accent hue is set on <html> at runtime, so follow it.
    const observer = new MutationObserver(readColor)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style"]
    })

    readColor()
    resize()
    onMotionChange()
    window.addEventListener("resize", resize)
    motion.addEventListener("change", onMotionChange)

    return () => {
      stop()
      observer.disconnect()
      window.removeEventListener("resize", resize)
      motion.removeEventListener("change", onMotionChange)
    }
  }, [])

  return (
    <div className={styles.snow} aria-hidden>
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}
