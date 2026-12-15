import { useEffect, useRef, useState } from 'react'
import RoseBloom from './RoseBloom'

const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v) => Math.min(1, Math.max(0, v))
// eases past full size, then settles, like a flower springing open
const spring = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2

// Branch layout on a 1389px-wide picture. flowers: [x, y, radius]. buds: [x, y].
const CLUSTERS = [
  { ax: 0,
    limbs: [[[105, -5], [150, 35], [240, 42], [300, 72], [395, 125], [452, 172]], [[60, 120], [10, 170], [-20, 190]], [[230, 40], [300, -5]]],
    flowers: [[40,12,26],[100,42,28],[62,60,20],[165,57,30],[212,77,33],[232,45,24],[162,97,27],[195,125,29],[250,132,26],[314,25,28],[326,87,34],[394,80,30],[398,142,28],[338,135,17],[430,100,15],[30,157,34],[70,172,32],[18,210,32],[90,152,22],[55,210,24]],
    buds: [[455,178],[447,150],[132,192],[122,170],[100,228],[376,168]] },
  { ax: 640,
    limbs: [[[790, -10], [715, 40], [660, 58], [600, 82], [525, 80]], [[680, 55], [690, 130], [660, 180]]],
    flowers: [[505,12,16],[570,14,32],[630,30,20],[662,42,23],[545,62,24],[607,68,27],[566,97,18],[692,24,22],[722,16,24],[762,48,22],[778,6,26],[700,72,22],[690,122,23],[655,153,20],[688,170,19]],
    buds: [[515,78],[522,97],[645,192],[666,196],[640,132]] },
  { ax: 870,
    limbs: [[[884, -10], [878, 60], [868, 130], [862, 200]]],
    flowers: [[842,30,26],[888,26,28],[915,10,20],[882,72,27],[850,52,18],[838,114,25],[890,122,18],[866,145,18],[906,48,15]],
    buds: [[815,94],[856,190],[871,204],[806,98]] },
  { ax: 1389,
    limbs: [[[1400, 0], [1290, 48], [1190, 90], [1100, 112], [975, 140]], [[1190, 90], [1185, 150]], [[1400, 190], [1320, 148]]],
    flowers: [[1330,24,40],[1266,30,32],[1190,20,22],[1124,50,30],[1200,62,29],[1086,104,33],[1026,122,29],[1025,146,24],[1215,102,29],[1182,142,27],[1256,112,22],[1300,72,29],[1370,66,32],[1355,170,29],[1388,182,27],[1076,14,14],[1372,120,26]],
    buds: [[964,140],[990,150],[1318,148],[1240,148],[1008,90]] },
]

function make(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  paint(c.getContext('2d'))
  return c
}

// One notched petal with veins, from (0,0) upward.
function paintPetal(g, r, wide = 0.6) {
  const fill = g.createLinearGradient(0, 0, 0, -r)
  fill.addColorStop(0, '#f26a93')
  fill.addColorStop(0.5, '#fca8c0')
  fill.addColorStop(1, '#ffe3ea')
  g.fillStyle = fill
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(-wide * r, -0.25 * r, -wide * 1.1 * r, -0.95 * r, -0.17 * r, -r)
  g.lineTo(0, -0.86 * r)
  g.lineTo(0.17 * r, -r)
  g.bezierCurveTo(wide * 1.1 * r, -0.95 * r, wide * r, -0.25 * r, 0, 0)
  g.fill()
  g.strokeStyle = 'rgba(214,75,120,0.3)'
  g.lineWidth = Math.max(0.5, r * 0.015)
  for (const x of [-0.22, 0, 0.22]) {
    g.beginPath()
    g.moveTo(0, -r * 0.08)
    g.quadraticCurveTo(x * r * 0.5, -r * 0.4, x * r, -r * 0.74)
    g.stroke()
  }
}

function paintFlower(g, x, y, r) {
  g.translate(x, y)
  g.scale(1, rand(0.82, 1))
  g.rotate(rand(0, 6.28))
  for (let i = 0; i < 5; i++) {
    paintPetal(g, r)
    g.rotate((Math.PI * 2) / 5)
  }
  g.shadowBlur = 0
  for (let i = 0; i < 12; i++) {
    const a = rand(0, 6.28), d = r * rand(0.2, 0.48)
    g.strokeStyle = '#d0446f'
    g.lineWidth = 0.8
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    g.stroke()
    g.fillStyle = i % 2 ? '#ffdc85' : '#fff'
    g.beginPath()
    g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.05, 0, 7)
    g.fill()
  }
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
const GROWTH = 170 // picture pixels per second

// Work out when the growing wood reaches every point.
function plan({ limbs, flowers, buds }, delay) {
  const segments = [], joints = []
  for (const limb of limbs) {
    // a side branch sprouts when the wood before it gets there
    let at = delay
    if (joints.length) at = joints.reduce((a, b) => (dist(a.p, limb[0]) < dist(b.p, limb[0]) ? a : b)).at
    joints.push({ p: limb[0], at })
    for (let i = 1; i < limb.length; i++) {
      const from = limb[i - 1], to = limb[i]
      const time = dist(from, to) / GROWTH
      segments.push({ from, to, ctrl: [from[0] + (to[0] - from[0]) * 0.55, from[1]], at, time, thick: Math.max(3, 13 - i * 2.3) })
      at += time
      joints.push({ p: to, at })
    }
  }
  const sprout = ([x, y]) => {
    const j = joints.reduce((a, b) => (dist(a.p, [x, y]) < dist(b.p, [x, y]) ? a : b))
    return { x, y, joint: j.p, at: j.at }
  }
  return { segments, flowers: flowers.map(sprout), buds: buds.map(sprout) }
}

// Draw the wood as far as it has grown at time t.
function drawBranch(g, { segments, flowers, buds }, t) {
  g.lineCap = 'round'
  for (const [color, width, lift] of [['#6d3a3c', 1, 0], ['#a96b62', 0.35, 0.15], ['rgba(255,245,252,0.8)', 0.22, 0.45]])
    for (const { from, to, ctrl, at, time, thick } of segments) {
      const u = clamp((t - at) / time)
      if (!u) continue
      const c = mix(from, ctrl, u), end = mix(c, mix(ctrl, to, u), u)
      g.strokeStyle = color
      g.lineWidth = thick * width * (0.6 + 0.4 * clamp((t - at) / (time * 2))) // wood thickens as it ages
      g.beginPath()
      g.moveTo(from[0], from[1] - thick * lift)
      g.quadraticCurveTo(c[0], c[1] - thick * lift, end[0], end[1] - thick * lift)
      g.stroke()
    }
  g.strokeStyle = '#a58d4c'
  g.lineWidth = 2
  for (const { x, y, joint, at } of [...flowers, ...buds]) {
    const u = clamp((t - at) / 0.6)
    if (!u) continue
    const ctrl = [joint[0], y]
    const c = mix(joint, ctrl, u), end = mix(c, mix(ctrl, [x, y], u), u)
    g.beginPath()
    g.moveTo(...joint)
    g.quadraticCurveTo(...c, ...end)
    g.stroke()
  }
  for (const { x, y, joint, at } of buds) {
    const u = clamp((t - at - 0.5) / 0.7)
    if (!u) continue
    g.save()
    g.translate(x, y)
    g.rotate(Math.atan2(y - joint[1], x - joint[0]) + Math.PI / 2)
    g.scale(spring(u), spring(u))
    g.translate(0, 7)
    paintPetal(g, 17, 0.5)
    g.fillStyle = '#9c7a3f'
    g.beginPath()
    g.ellipse(0, 0, 4, 5, 0, 0, 7)
    g.fill()
    g.restore()
  }
}

// start: begin the scene (set it to true once the heart loader has finished)
// autoBloom: the heart blooms into the rose by itself, no second tap
export default function Home({ name, start = true, autoBloom = true }) {
  const canvasRef = useRef(null)
  // the greeting appears once the rose has fully opened
  const [bloomed, setBloomed] = useState(false)

  useEffect(() => {
    if (!start) return
    const canvas = canvasRef.current
    const g = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const petals = [0.5, 0.58, 0.66, 0.74].map((wide) =>
      make(128, 128, (c) => {
        c.shadowColor = '#ff8fbc'
        c.shadowBlur = 18
        c.translate(64, 104)
        paintPetal(c, 80, wide)
      }),
    )
    const soft = petals.map((p) => make(18, 18, (c) => c.drawImage(p, 0, 0, 18, 18)))
    const glow = (color) =>
      make(64, 64, (c) => {
        const f = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        f.addColorStop(0, color)
        f.addColorStop(0.45, color)
        f.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = f
        c.fillRect(0, 0, 64, 64)
      })
    const flake = glow('rgba(255,255,255,0.95)')
    // a tiny six-armed snowflake
    const crystal = make(48, 48, (c) => {
      c.translate(24, 24)
      c.strokeStyle = '#fff'
      c.lineCap = 'round'
      c.shadowColor = 'rgba(255,215,235,0.9)'
      c.shadowBlur = 3
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3)
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(0, -20)
        c.stroke()
        c.lineWidth = 1.5
        for (const [y, len] of [[-13, 7], [-7, 5]]) {
          c.beginPath()
          c.moveTo(-len, y - len)
          c.lineTo(0, y)
          c.lineTo(len, y - len)
          c.stroke()
        }
      }
    })
    const light = glow('rgba(255,196,170,0.5)')

    let w, h, s, clusters, blooms, items, lights, frame
    let t = still ? 30 : 0
    let last = performance.now()

    // Most petals break away from real blossoms; snow comes from the sky.
    const spawn = (kind, first) => {
      const from = kind === 'petal' && Math.random() < 0.75 ? blooms[Math.floor(rand(0, blooms.length))] : null
      return {
        kind,
        x: from ? from.x : rand(-60, w),
        y: from ? from.y : still ? rand(0, h) : -rand(20, first && (kind === 'snow' || kind === 'flake') ? h : 80),
        delay: !first ? t : kind === 'petal' ? rand(6, 13) : kind === 'blur' ? rand(3, 8) : 2.5,
        r: kind === 'petal' ? rand(4, 10) : kind === 'blur' ? rand(3, 6) : kind === 'flake' ? rand(2.5, 5) : rand(1.5, 5),
        fall: kind === 'petal' ? rand(34, 68) : rand(18, 46),
        image: Math.floor(rand(0, 4)),
        swing: rand(0, 6.28),
        turn: rand(-0.9, 0.9),
        flip: rand(0.6, 2),
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      s = Math.min(1.8, Math.max(0.55, w / 1389))
      const k = s * dpr
      blooms = []
      clusters = CLUSTERS.filter((_, i) => w >= 700 || i !== 1).map((cluster) => {
        const anchor = (cluster.ax / 1389) * w
        // each cluster starts at its own moment
        const tree = plan(cluster, [0.3, 1.3, 1.9, 0.8][CLUSTERS.indexOf(cluster)])
        const flowers = cluster.flowers.map(([x, y, r], i) => {
          const box = r * 2.2 + 48
          const sprite = make(box * k, box * k, (c) => {
            c.scale(k, k)
            c.shadowColor = 'rgba(255,130,180,0.9)'
            c.shadowBlur = 16 * k
            paintFlower(c, box / 2, box / 2, r * 1.08)
          })
          const dx = (x - cluster.ax) * s
          blooms.push({ x: anchor + dx, y: y * s })
          // open once its stalk has grown
          const begin = tree.flowers[i].at + 0.6 + rand(0, 0.4)
          return { sprite, dx, dy: y * s, size: box * s, begin }
        })
        return { ax: cluster.ax, tree, flowers, anchor }
      })
      const amount = Math.min(1.3, Math.max(0.4, (w * h) / 1300000))
      const many = (kind, n) => Array.from({ length: Math.round(n * amount) }, () => spawn(kind, true))
      items = [...many('blur', 55), ...many('petal', 42), ...many('snow', 160), ...many('flake', 90)]
      lights = Array.from({ length: 24 }, () => ({ x: rand(0, w), y: rand(h * 0.3, h), r: rand(6, 26), phase: rand(0, 6.28) }))
    }

    const draw = (now) => {
      const dt = still ? 0 : Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      g.clearRect(0, 0, w, h)

      // faint, slowly breathing lights far away
      for (const l of lights) {
        g.globalAlpha = clamp(t / 3) * (0.18 + 0.14 * Math.sin(t * 0.7 + l.phase))
        g.drawImage(light, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2)
      }
      g.globalAlpha = 1

      // branches grow from their base, then their blossoms open
      clusters.forEach((c, i) => {
        g.save()
        g.translate(c.anchor, 0)
        g.rotate(Math.sin(t * 0.8 + i * 1.7) * 0.008)
        g.save()
        g.scale(s, s)
        g.translate(-c.ax, 0)
        drawBranch(g, c.tree, t)
        g.restore()
        for (const f of c.flowers) {
          const p = clamp((t - f.begin) / 1.4)
          if (!p) continue
          const size = f.size * (0.12 + 0.88 * spring(p))
          g.save()
          g.globalAlpha = clamp(p * 3)
          g.translate(f.dx, f.dy)
          g.rotate((1 - p) * -0.9)
          g.drawImage(f.sprite, -size / 2, -size / 2, size, size)
          g.restore()
        }
        g.restore()
      })

      for (const o of items) {
        const age = t - o.delay
        if (age < 0 && !still) continue
        const swing = Math.sin(t * 1.3 + o.swing)
        // a petal lets go slowly before the air carries it
        const loose = o.kind === 'petal' ? clamp(age / 1.5) : 1
        o.x += (14 + swing * 26) * loose * dt
        o.y += o.fall * (0.15 + 0.85 * loose) * dt
        if (o.y > h + 30 || o.x > w + 60) Object.assign(o, spawn(o.kind, false))
        const appear = still ? 1 : clamp(age / 0.8)
        g.save()
        g.translate(o.x, o.y)
        if (o.kind === 'snow') {
          g.globalAlpha = 0.75 * appear
          g.drawImage(flake, -o.r, -o.r, o.r * 2, o.r * 2)
        } else if (o.kind === 'flake') {
          g.globalAlpha = 0.9 * appear
          g.rotate(o.swing + t * o.turn * 0.5)
          g.drawImage(crystal, -o.r, -o.r, o.r * 2, o.r * 2)
        } else {
          g.globalAlpha = (o.kind === 'blur' ? 0.45 : 0.95) * appear
          g.rotate(o.swing + t * o.turn)
          g.scale(0.35 + 0.65 * Math.abs(Math.cos(t * o.flip + o.swing)), 1)
          const image = o.kind === 'blur' ? soft[o.image] : petals[o.image]
          g.drawImage(image, -o.r * 1.3, -o.r * 1.3, o.r * 2.6, o.r * 2.6)
        }
        g.restore()
      }
      frame = requestAnimationFrame(draw)
    }

    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [start])

  return (
    <main className="home fixed inset-0 overflow-hidden text-center text-rose-100">
      {/* no "precedence" here: it would make React wait and keep the old screen showing */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;800&display=swap" />
      <style>{`
        .home { font-family: 'Shippori Mincho', serif;
          background: radial-gradient(circle at 78% 30%, rgba(255,240,230,0.5) 0 26px, rgba(255,200,215,0.25) 60px, transparent 190px),
            radial-gradient(ellipse 60% 45% at 50% 8%, rgba(255,170,200,0.4), transparent),
            linear-gradient(#7d3468, #b3578a 45%, #55294f) }
        .rise { opacity: 0; animation: rise 1.6s ease-out forwards; text-shadow: 0 0 18px #ff7fae, 0 2px 8px #1d0d20 }
        @keyframes rise { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { .rise { animation: none; opacity: 1 } }
      `}</style>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* tap the heart, watch the rose bloom */}
      {start && <RoseBloom autoStart={autoBloom} onBloom={() => setBloomed(true)} onReset={() => setBloomed(false)} />}
      <div className="pointer-events-none relative flex h-full flex-col items-center justify-end px-6 pb-20 sm:pb-24">
        {bloomed && (
          <>
            <p className="rise text-lg" style={{ animationDelay: '0.2s' }}>This is for you</p>
            <h1 className="rise mt-3 text-4xl font-extrabold leading-tight text-cyan-100 sm:text-6xl" style={{ animationDelay: '1.2s' }}>
              TUUUUUUUUU<br />{name}
            </h1>
            <p className="rise mt-4 max-w-sm text-lg" style={{ animationDelay: '2.4s' }}>
              This is very very speical guuu only for Youuuuuuu😍
            </p>
          </>
        )}
      </div>
    </main>
  )
}