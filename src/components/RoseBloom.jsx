import { useEffect, useRef, useState } from 'react'
import * as T from 'three'

const rnd = Math.random
const PI = Math.PI
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x) => x * x * (3 - 2 * x)
const lerp = (a, b, t) => a + (b - a) * t

const LAYERS = [3, 4, 5, 7, 8, 9, 10, 11, 13].map((n, l) => ({
  n,
  L: (0.5 + l * 0.13) * 0.72,
  W: (0.34 + l * 0.065) * 0.72,
  r0: (0.03 + l * 0.02) * 0.72,
  am: 0.5 + l * 0.2,
}))
const NL = LAYERS.length - 1
const FLOOR = -3.05
const SU = 24
const SV = 18
const STEM = 900
const SHIFT = -0.08 // negative lifts the finished rose a bit above centre, leaving room for text below

const LOVE = ['I love you', 'Je t’aime', 'Te amo', 'Ti amo', 'Ich liebe dich', 'Eu te amo', 'Ik hou van jou', 'Jag älskar dig', 'Kocham cię', 'Te iubesc', 'Szeretlek', 'Seni seviyorum', 'Mahal kita', 'Aku cinta kamu', 'Anh yêu em', 'Я тебя люблю', 'मैं तुमसे प्यार करता हूँ', 'म तिमीलाई माया गर्छु', 'আমি তোমাকে ভালোবাসি', 'أحبك', 'دوستت دارم', 'אני אוהב אותך', '사랑해', '愛してる', '我爱你', 'ฉันรักคุณ', 'Rakastan sinua', 'Σ’ αγαπώ', 'Nakupenda', 'Aloha wau iā ʻoe', 'Mi amas vin', 'Ég elska þig', 'Te dua', 'Maite zaitut', 'Tha gaol agam ort', 'Ndinokuda', 'நான் உன்னை காதலிக்கிறேன்', 'ខ្ញុំស្រលាញ់អ្នក']
const ASC = '.:-=+*#%@/|<>~^0123456789'

// triangle indices for a petal grid
const INDEX = []
for (let a = 0; a < SU; a++)
  for (let b = 0; b < SV; b++) {
    const i = a * (SV + 1) + b
    INDEX.push(i, i + 1, i + SV + 1, i + 1, i + SV + 2, i + SV + 1)
  }

// Petal skin: rows of "I love you" in many languages mixed with ascii noise.
function makeSkin() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')
  x.fillStyle = 'rgb(150,150,150)'
  x.fillRect(0, 0, 1024, 1024)
  x.textBaseline = 'middle'
  for (let y = 18; y < 1024; y += 34) {
    let px = -rnd() * 60
    while (px < 1024) {
      const asc = rnd() < 0.45
      const t = asc ? Array.from({ length: 4 + ((rnd() * 10) | 0) }, () => ASC[(rnd() * ASC.length) | 0]).join('') : LOVE[(rnd() * LOVE.length) | 0]
      x.font = asc ? '26px "Courier New",monospace' : '26px "Noto Sans","Segoe UI",system-ui,sans-serif'
      const l = (200 + rnd() * 55) | 0
      x.fillStyle = `rgba(255,${l},${l},${0.55 + 0.45 * rnd()})`
      x.fillText(t, px, y)
      px += x.measureText(t).width + 14
    }
  }
  const tx = new T.CanvasTexture(c)
  tx.wrapS = tx.wrapT = T.RepeatWrapping
  tx.anisotropy = 8
  return tx
}

function makeGlow() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.4, 'rgba(255,255,255,.5)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
}

// Bend one petal. open = 0 is a tight bud, open = 1 is fully bloomed.
function shape(p, open) {
  const { Ly, U, V, N, li } = p
  const pos = p.obj.geometry.attributes.position.array
  const a0 = 0.05 + 0.03 * li + Ly.am * open
  let c = lerp(-0.45, 0.35 + 0.5 * (li / NL), open)
  if (Math.abs(c) < 0.03) c = 0.03
  const ca = Math.cos(a0), sa = Math.sin(a0), wrap = 1 - 0.7 * open
  for (let i = 0; i < N; i++) {
    const u = U[i], v = V[i], ac = a0 + c * u
    const x = Ly.r0 + (Ly.L * (ca - Math.cos(ac))) / c
    const y = (Ly.L * (Math.sin(ac) - sa)) / c
    const R = Math.max(x, 0.05)
    const w = Ly.W * Math.pow(Math.max(Math.sin(PI * (0.1 + 0.9 * u)), 0), 0.42) * (1 + 0.3 * open) * (1 + 0.06 * Math.sin(u * 13 + li) * u)
    const ph = clamp((v * w) / R * wrap, -2.4, 2.4)
    pos[i * 3] = R * Math.cos(ph)
    pos[i * 3 + 1] = y + open * (0.08 * Math.sin(v * 2.2) * u * u + 0.05 * Math.sin(v * 7 + li * 2) * u * u * u)
    pos[i * 3 + 2] = R * Math.sin(ph)
  }
  p.obj.geometry.attributes.position.needsUpdate = true
}

function disposeObject(o) {
  o.geometry?.dispose()
  o.material?.dispose()
}

/**
 * A glowing heart waits in the middle. Tap it and it condenses into a bud that
 * blooms into a rose made of "I love you" in many languages. Drag to spin the
 * rose, tap or shake to loosen petals. Transparent, so it sits on top of any
 * background.
 *
 * Props
 *  - onBloom: called once the rose has fully opened
 *  - onReset: called when "replay" is pressed
 *  - autoStart: skip the tap and bloom on its own after a moment
 */
export default function RoseBloom({ onBloom, onReset, autoStart = false }) {
  const canvasRef = useRef(null)
  const api = useRef({})
  const callbacks = useRef({})
  callbacks.current = { onBloom, onReset }
  const [hint, setHint] = useState(autoStart ? null : { a: 'touch the heart', b: 'tap in the center' })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    // the colours were tuned for the old linear pipeline; keep them looking the same on new three versions
    const colorManagement = T.ColorManagement ? T.ColorManagement.enabled : undefined
    if (T.ColorManagement) T.ColorManagement.enabled = false
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.LinearSRGBColorSpace
    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(45, 1, 0.1, 100)
    const world = new T.Group()
    scene.add(world)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const glow = makeGlow()
    const skins = Array.from({ length: 6 }, makeSkin)
    const mkMat = (size, op = 1) =>
      new T.PointsMaterial({ size, map: glow, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })

    let heart, heartBase, heartTgt, stem, leaves
    let petals = [], fallen = [], regenQ = []
    let stage = 'heart', st0 = 0, time = 0
    let yaw = 0, pitch = 0.05, yawV = 0, tgtY = -0.4, dist = 8, zoom = 1, shift = 0
    let shakeE = 0, lastShed = 0, userCam = false, down = false
    let px = 0, py = 0, sx = 0, sy = 0, sT = 0
    let width = 1, height = 1, frameId

    function mkPetal(li, k, g) {
      const Ly = LAYERS[li]
      const N = (SU + 1) * (SV + 1)
      const U = new Float32Array(N), V = new Float32Array(N), C = new Float32Array(N * 3), UV = new Float32Array(N * 2)
      const col = new T.Color()
      const lt = 0.36 + (0.22 * li) / NL + (k % 2 ? 0.05 : 0) + rnd() * 0.04
      const hue = 0.97 + rnd() * 0.025
      const ox = rnd(), oy = rnd(), flip = rnd() < 0.5
      for (let a = 0; a <= SU; a++)
        for (let b = 0; b <= SV; b++) {
          const i = a * (SV + 1) + b, u = a / SU, v = (b / SV) * 2 - 1
          U[i] = u
          V[i] = v
          UV[i * 2] = (flip ? 1 - (v + 1) / 2 : (v + 1) / 2) + ox
          UV[i * 2 + 1] = u + oy
          const vein = 1 - 0.1 * Math.pow(Math.abs(Math.sin(v * PI * 4)), 3)
          const rim = Math.pow(Math.abs(v), 6) * 0.1 + Math.pow(u, 10) * 0.12
          col.setHSL(hue % 1, 0.62 + 0.2 * (1 - u), clamp(lt * (0.62 + 0.5 * u) * vein + rim, 0, 0.85))
          C.set([col.r, col.g, col.b], i * 3)
        }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3))
      geo.setAttribute('color', new T.BufferAttribute(C, 3))
      geo.setAttribute('uv', new T.BufferAttribute(UV, 2))
      geo.setIndex(INDEX)
      const m = new T.MeshBasicMaterial({ map: skins[(rnd() * skins.length) | 0], vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0 })
      m.color.setScalar(1.6)
      const obj = new T.Mesh(geo, m)
      obj.rotation.y = (k / Ly.n) * 2 * PI + li * 0.9 + g * 0.37
      obj.position.y = -0.025 * (NL - li)
      obj.frustumCulled = false
      world.add(obj)
      return { obj, Ly, li, k, g, U, V, N, st: 'on' }
    }

    function build() {
      // heart
      const N = 5200
      heartBase = new Float32Array(N * 3)
      heartTgt = new Float32Array(N * 3)
      const col = new Float32Array(N * 3)
      for (let i = 0; i < N; i++) {
        const t = rnd() * 2 * PI, s = Math.pow(rnd(), 0.35)
        const x = 16 * Math.pow(Math.sin(t), 3)
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
        heartBase.set([x * s * 0.115, y * s * 0.115 + 0.3, (rnd() - 0.5) * (2.4 - s * 1.4)], i * 3)
        const a = rnd() * 2 * PI, b = Math.acos(2 * rnd() - 1)
        heartTgt.set([0.28 * Math.sin(b) * Math.cos(a), 0.55 + 0.55 * Math.cos(b) * 0.9, 0.28 * Math.sin(b) * Math.sin(a)], i * 3)
        const k = 0.55 + 0.45 * rnd()
        col.set([k, 0.25 * k + 0.1 * s, 0.5 * k], i * 3)
      }
      const hg = new T.BufferGeometry()
      hg.setAttribute('position', new T.BufferAttribute(heartBase.slice(), 3))
      hg.setAttribute('color', new T.BufferAttribute(col, 3))
      heart = new T.Points(hg, mkMat(0.05))
      world.add(heart)

      // stem
      const sp = new Float32Array(STEM * 3), sc = new Float32Array(STEM * 3)
      for (let i = 0; i < STEM; i++) {
        const t = i / STEM, a = rnd() * 2 * PI, r = 0.035 * (1 + 0.4 * rnd())
        sp.set([0.14 * Math.sin(t * 3.2) + Math.cos(a) * r, FLOOR + t * (-FLOOR + 0.05), Math.sin(a) * r], i * 3)
        const g = 0.7 + 0.3 * rnd()
        sc.set([0.3 * g, g, 0.7 * g], i * 3)
      }
      const sg = new T.BufferGeometry()
      sg.setAttribute('position', new T.BufferAttribute(sp, 3))
      sg.setAttribute('color', new T.BufferAttribute(sc, 3))
      stem = new T.Points(sg, mkMat(0.045))
      stem.geometry.setDrawRange(0, 0)
      world.add(stem)

      // leaves
      const LN = 1500, lp = new Float32Array(LN * 3), lc = new Float32Array(LN * 3)
      for (let i = 0; i < LN; i++) {
        const side = i % 2 ? 1 : -1, hy = side > 0 ? -1.2 : -1.9, th = side > 0 ? 0.4 : PI + 0.5
        const u = rnd(), mid = rnd() < 0.25, v = mid ? 0 : rnd() * 2 - 1
        const w = 0.26 * Math.sin(PI * u) * v, dx = Math.cos(th), dz = Math.sin(th)
        lp.set([0.14 * Math.sin(((hy - FLOOR) / (-FLOOR + 0.05)) * 3.2) + dx * u * 1.1 - dz * w, hy + 0.5 * u - 0.45 * u * u, dz * u * 1.1 + dx * w], i * 3)
        lc.set([0.35, 1, 0.7].map((x) => x * (0.6 + 0.4 * rnd())), i * 3)
      }
      const lg = new T.BufferGeometry()
      lg.setAttribute('position', new T.BufferAttribute(lp, 3))
      lg.setAttribute('color', new T.BufferAttribute(lc, 3))
      leaves = new T.Points(lg, mkMat(0.04, 0))
      world.add(leaves)

      // petals
      petals = []
      regenQ = []
      let g = 0
      LAYERS.forEach((Ly, li) => {
        for (let k = 0; k < Ly.n; k++) petals.push(mkPetal(li, k, g++))
      })
      petals.forEach((p) => shape(p, 0))
    }

    function enterReady() {
      stage = 'ready'
      setReady(true)
      setHint({ a: 'drag to rotate', b: 'tap or shake to shed petals' })
      callbacks.current.onBloom?.()
    }

    // jump straight to the finished rose (reduced motion)
    function finish() {
      heart.visible = false
      stem.geometry.setDrawRange(0, STEM)
      leaves.material.opacity = 1
      petals.forEach((p) => {
        p.obj.material.opacity = 1
        shape(p, 1)
      })
      pitch = 0.12
      zoom = 0.72
      tgtY = -0.1
      shift = SHIFT
      enterReady()
    }

    function reset() {
      ;[...world.children].forEach((o) => {
        world.remove(o)
        disposeObject(o)
      })
      fallen.forEach((p) => {
        scene.remove(p.obj)
        disposeObject(p.obj)
      })
      fallen = []
      stage = 'heart'
      yaw = 0
      pitch = 0.05
      tgtY = -0.4
      zoom = 1
      shift = 0
      userCam = false
      time = 0
      build()
      setReady(false)
      setHint(autoStart ? null : { a: 'touch the heart', b: 'tap in the center' })
      if (still) finish()
    }
    api.current.reset = () => {
      reset()
      callbacks.current.onReset?.()
    }

    function dropOne(imp = 0) {
      const on = petals.filter((p) => p.st === 'on')
      if (!on.length) return
      const top = Math.max(...on.map((p) => p.li))
      const c = on.filter((p) => p.li === top)
      const p = c[(rnd() * c.length) | 0]
      scene.attach(p.obj)
      p.st = 'fall'
      p.vel = new T.Vector3((rnd() - 0.5) * 0.7 + imp, 0.5 + rnd() * 0.4, (rnd() - 0.5) * 0.7)
      p.av = new T.Vector3(rnd() * 2 - 1, rnd() * 1.6 - 0.8, rnd() * 2 - 1)
      p.ph = rnd() * 6
      p.t = 0
      fallen.push(p)
      regenQ.push({ t: 1.2 + rnd() * 1.5, li: p.li, k: p.k, g: p.g })
    }
    const dropPetal = (imp = 0, n = 1) => {
      for (let i = 0; i < n; i++) dropOne(imp)
    }

    function startGrow() {
      userCam = false
      stage = 'grow'
      st0 = time
      setHint(null)
    }

    // input
    const onDown = (e) => {
      down = true
      px = sx = e.clientX
      py = sy = e.clientY
      sT = performance.now()
      canvas.setPointerCapture(e.pointerId)
      if (stage === 'heart') startGrow()
    }
    const onMove = (e) => {
      if (!down) return
      if (stage !== 'ready' && stage !== 'bloom') return
      userCam = true
      const dx = e.clientX - px, dy = e.clientY - py
      px = e.clientX
      py = e.clientY
      yaw += dx * 0.009
      yawV = dx * 0.009 * 60
      pitch = clamp(pitch + dy * 0.006, -0.15, 1.5)
      shakeE += Math.abs(dx) + Math.abs(dy) * 0.5
      if (stage === 'ready' && shakeE > 200 && time - lastShed > 0.5) {
        shakeE = 0
        lastShed = time
        dropPetal(Math.sign(dx) * 0.9, 2)
      }
    }
    const onUp = (e) => {
      if (!down) return
      down = false
      if (stage === 'ready' && Math.hypot(e.clientX - sx, e.clientY - sy) < 8 && performance.now() - sT < 350) dropPetal(0, 2)
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)

    const resize = () => {
      width = canvas.clientWidth || 1
      height = canvas.clientHeight || 1
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      dist = 8 / Math.min(1, (width / height) * 1.55)
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', resize)

    let last = performance.now()
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      time += dt

      if (stage === 'heart') {
        const b = 1 + 0.07 * Math.pow(Math.max(Math.sin(time * 3.2), 0), 3)
        heart.scale.setScalar(b)
        yaw += dt * 0.35
        heart.material.opacity = 1
        if (autoStart && time > 1.2) startGrow()
      } else if (stage === 'grow') {
        const t = time - st0, cp = ease(clamp(t / 0.6))
        const hp = heart.geometry.attributes.position.array, sw = cp * 5
        for (let i = 0; i < hp.length; i += 3) {
          const x = lerp(heartBase[i], heartTgt[i], cp), y = lerp(heartBase[i + 1], heartTgt[i + 1], cp), z = lerp(heartBase[i + 2], heartTgt[i + 2], cp)
          const a = sw * (1 - cp * 0.3), cs = Math.cos(a), sn = Math.sin(a)
          hp[i] = x * cs - z * sn
          hp[i + 1] = y
          hp[i + 2] = x * sn + z * cs
        }
        heart.geometry.attributes.position.needsUpdate = true
        heart.scale.setScalar(1)
        heart.material.opacity = 1 - ease(clamp((t - 0.3) / 0.35))
        stem.geometry.setDrawRange(0, Math.floor(STEM * ease(clamp(t / 0.6))))
        const bf = ease(clamp(t / 0.4))
        petals.forEach((p) => (p.obj.material.opacity = bf))
        leaves.material.opacity = ease(clamp((t - 0.2) / 0.5))
        yaw += dt * 0.5
        const e = ease(clamp(t / 0.7))
        pitch = lerp(0.05, 0.93, e)
        tgtY = lerp(-0.4, 0.4, e)
        zoom = lerp(1, 0.55, e)
        if (t > 0.7) {
          stage = 'bloom'
          st0 = time
          heart.visible = false
        }
      } else if (stage === 'bloom') {
        const p = clamp((time - st0) / 9)
        petals.forEach((q) => {
          if (q.st !== 'on') return
          shape(q, ease(clamp((p - (NL - q.li) * 0.027) / 0.7)))
        })
        if (!userCam) {
          const A = ease(clamp(p / 0.5)), B = ease(clamp((p - 0.5) / 0.5))
          pitch = p < 0.5 ? lerp(0.93, 1.0, A) : lerp(1.0, 0.12, B)
          zoom = p < 0.5 ? lerp(0.55, 0.8, A) : lerp(0.8, 0.72, B)
          tgtY = p < 0.5 ? lerp(0.4, 0.1, A) : lerp(0.1, -0.1, B)
        } else zoom += (0.72 - zoom) * Math.min(1, dt * 2)
        if (!down) yaw += dt * 0.5 * (1 - p * 0.6)
        if (p >= 1) enterReady()
      } else if (!down) {
        yaw += yawV * dt + dt * 0.12
        yawV *= 0.94
      }

      // new petals grow back where others fell
      for (let i = regenQ.length - 1; i >= 0; i--) {
        const q = regenQ[i]
        q.t -= dt
        if (q.t <= 0 && stage === 'ready') {
          regenQ.splice(i, 1)
          const p = mkPetal(q.li, q.k, q.g)
          p.st = 'grow'
          p.gt = 0
          petals.push(p)
          shape(p, 0.35)
          p.obj.scale.setScalar(0.15)
        }
      }
      petals.forEach((p) => {
        if (p.st === 'grow') {
          p.gt += dt
          const f = ease(clamp(p.gt / 3.5))
          p.obj.scale.setScalar(0.15 + 0.85 * f)
          shape(p, lerp(0.35, 1, f))
          p.obj.material.opacity = Math.min(1, p.gt * 1.2)
          if (f >= 1) p.st = 'on'
        } else if (p.st === 'on') p.obj.material.opacity = Math.min(p.obj.material.opacity + dt * 2, 1)
      })

      // falling petals
      for (let i = fallen.length - 1; i >= 0; i--) {
        const p = fallen[i], o = p.obj
        if (p.st === 'fall') {
          p.t += dt
          p.vel.y = Math.max(p.vel.y - 1.6 * dt, -1.1)
          p.vel.x += Math.sin(time * 2.2 + p.ph) * 0.9 * dt
          p.vel.z += Math.cos(time * 1.7 + p.ph) * 0.9 * dt
          o.position.addScaledVector(p.vel, dt)
          o.rotation.x += p.av.x * dt * 1.4
          o.rotation.y += p.av.y * dt * 1.4
          o.rotation.z += p.av.z * dt * 1.4
          if (o.position.y <= FLOOR) {
            o.position.y = FLOOR
            p.st = 'ground'
            p.t = 0
          }
        } else {
          p.t += dt
          o.material.opacity = 1 - clamp((p.t - 4) / 4)
          if (p.t > 8) {
            scene.remove(o)
            disposeObject(o)
            fallen.splice(i, 1)
            const j = petals.indexOf(p)
            if (j >= 0) petals.splice(j, 1)
          }
        }
      }

      // once it blooms, slide the rose up a little to make room for the text below it
      shift += ((stage === 'heart' || stage === 'grow' ? 0 : SHIFT) - shift) * Math.min(1, dt * 2)
      camera.setViewOffset(width, height, 0, -height * shift, width, height)

      world.rotation.y = yaw
      camera.position.set(0, tgtY + dist * zoom * Math.sin(pitch), dist * zoom * Math.cos(pitch))
      camera.lookAt(0, tgtY, 0)
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(frame)
    }

    resize()
    build()
    if (still) finish()
    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      world.children.forEach(disposeObject)
      fallen.forEach((p) => disposeObject(p.obj))
      glow.dispose()
      skins.forEach((s) => s.dispose())
      renderer.dispose()
      if (T.ColorManagement && colorManagement !== undefined) T.ColorManagement.enabled = colorManagement
    }
  }, [autoStart])

  return (
    <>
      <style>{`
        .rose-hint { animation: roseFade 1s ease-out both; text-shadow: 0 0 18px #ff4f87, 0 2px 8px #1d0d20 }
        @keyframes roseFade { from { opacity: 0 } to { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .rose-hint { animation: none } }
      `}</style>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full cursor-pointer touch-none" />
      {hint && (
        <div key={hint.a} className="rose-hint pointer-events-none absolute inset-x-0 bottom-6 text-center text-xl italic tracking-wide">
          {hint.a}
          <small className="mt-1.5 block text-[11px] uppercase tracking-[0.2em] text-pink-300 [text-shadow:none]">{hint.b}</small>
        </div>
      )}
      {ready && (
        <button
          type="button"
          onClick={() => api.current.reset?.()}
          className="absolute right-4 top-4 z-10 cursor-pointer rounded-full border border-emerald-300/40 px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-emerald-300"
        >
          replay
        </button>
      )}
    </>
  )
}