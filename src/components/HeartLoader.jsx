import { useEffect, useRef, useState } from 'react'

const BASE = [
  'I love you', 'Love you', 'Je t’aime', 'Te amo', 'Ti amo', 'Ich liebe dich',
  'Eu te amo', 'Ik hou van jou', 'Jag älskar dig', 'Kocham cię', 'Te iubesc',
  'Szeretlek', 'Miluji tě', 'Seni seviyorum', 'Aloha wau iā ʻoe', 'Nakupenda',
  'Mahal kita', 'Aku cinta kamu', 'Anh yêu em', 'Σ’ αγαπώ', 'Я тебя люблю',
  'म तिमीलाई माया गर्छु', 'मैं तुमसे प्यार करता हूँ', 'আমি তোমাকে ভালোবাসি',
  'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', 'நான் உன்னை காதலிக்கிறேன்', 'నేను నిన్ను ప్రేమిస్తున్నాను',
  'أحبك', 'دوستت دارم', 'אני אוהב אותך', '사랑해', '사랑해요', '愛してる', '大好き',
  '我爱你', '我愛你', 'ฉันรักคุณ',
  'Jeg elsker dig', 'Jeg elsker deg', 'Rakastan sinua', 'Volim te', 'Ljubim te',
  'Обичам те', 'Я тебе кохаю', 'T’estimo', 'Ek is lief vir jou', 'Ngiyakuthanda',
  'Seni sevirəm', 'Men seni sevaman', 'Ես սիրում եմ քեզ', 'მე შენ მიყვარხარ', 'እወድሃለሁ',
  'હું તને પ્રેમ કરું છું', 'माझं तुझ्यावर प्रेम आहे', 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ',
  'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', 'මම ඔයාට ආදරෙයි',
  'Saya cintakan mu', 'Tha gaol agam ort', 'Tá grá agam duit', 'Rwy’n dy garu di',
  'Au domoni iko', 'Ofa atu', 'Ndinokuda', 'Ndimakukonda', 'Ina son ka', 'Maite zaitut',
  'Tiako ianao', 'Waan ku jecelahay', 'Inħobbok', 'Tave myliu', 'Es tevi mīlu',
  'Kei te aroha au i a koe', 'Mo nifẹ rẹ', 'Ahụrụ m gị n’anya', 'Kuv hlub koj',
  'Ég elska þig', 'Ma armastan sind', 'Ľúbim ťa', 'Te dua', 'Те сакам', 'Би чамд хайртай',
]
const MORE = ["Quiérote", "Dji t’ voe volti", "Te veuggio ben", "Te vojo ben", "It veuj bin", "Ja će lubuju", "Jô cë kòchóm", "Przaja ci", "Mun ráhkistan du", "A loue ye", "Ich haaj van dich", "K zien je geirne", "Мин һине яратам", "Эпӗ сана юрататӑп", "Мин эйигин таптыыбын", "Æз дæ уарзын", "Суна хьо веза", "Men seni sevem", "مەن سىزنى ياخشى كۆرىمەن", "من ترا دوست داراں", "Ngiyakutsandza", "Nĩngwendete", "Aheri", "Melɔ̃ wò", "Misumɔɔ bo", "Ḥemmleɣ-kem", "Ndikusole", "Nalikutemwa", "Nkhukutemwa", "Ambo cinto ka awak", "Namumutan ta ka", "Hinihigugma ta ikaw", "Kaluguran daka", "Inaro taka", "Ei nangbu nungsi", "Ka hmangaih che", "Nga ieid ia phi", "Yaan ninan mokepe", "म्हूं थनै प्रेम करूं", "मैं तोर ले मया करथंव", "ང་ཁྱོད་ལུ་དགའ", "Yokwe eok", "Kua inangaro au ia koe", "Inche poyeneimi", "Kenkamken", "Ego te amo", "Te diligo", "Φιλῶ σε", "Ἐρῶ σου", "त्वयि स्निह्यामि", "Ic þē lufie", "I love thee", "Ek ann þér", "Ik frijō þuk", "Je vos aim", "Ich minne dich", "吾愛汝", "君を恋ふ", "Nimitztlazohtla", "Ez te hez dikim", "Мен сені жақсы көремін", "Мен сени сүйөм", "Men seni söýýärin", "Мин сине яратам", "Ман туро дӯст медорам", "زه له تا سره مینه لرم", "میں تم سے محبت کرتا ہوں", "میں تم سے محبت کرتی ہوں", "Я цябе кахаю", "Волим те", "Quérote", "T’estim", "T’aimi", "Ti tengu caru", "Ti vogghiu beni", "Te voglio bene assaje", "Ti voglio bene", "T’istimo", "Jau hai gugent tai", "Ti vuei ben", "Ech hunn dech gär", "Ik hâld fan dy", "Ich liäbe di", "I mog di", "Ich hab dich lieb", "Ik heff di leev", "Eg elski teg", "Eg elskar deg", "Da garout a ran", "My a’th kar", "Ta graih aym ort", "איך האָב דיך ליב", "Mi amas vin", "Io te ama", "mi olin e sina", "qamuSHa’", "Սիրում եմ քեզ", "ང་ཁྱེད་རང་ལ་དགའ་པོ་ཡོད", "ချစ်တယ်", "ខ្ញុំស្រលាញ់អ្នក", "ຂ້ອຍຮັກເຈົ້າ", "মই তোমাক ভাল পাওঁ", "ମୁଁ ତୁମକୁ ଭଲ ପାଏ", "हांव तुजो मोग करता", "हम अहाँ सँ प्रेम करैत छी", "हम तोहसे प्यार करीले", "مان توسان پيار ڪريان ٿو", "Aku tresna sliramu", "Abdi bogoh ka anjeun", "Gihigugma tika", "Palangga ta ka", "Ay-ayaten ka", "Hau hadomi o", "我鍾意你", "我愛汝", "我喜欢你", "사랑합니다", "愛しています", "すきだよ", "ผมรักคุณ", "Em yêu anh", "मुझे तुमसे प्यार है", "मैं तुमसे प्यार करती हूँ", "म तपाईंलाई माया गर्छु", "ভালোবাসি", "நான் உன்னை நேசிக்கிறேன்", "أهواك", "أعشقك", "بحبك", "نحبك", "عاشقتم", "אני אוהבת אותך", "Люблю тебя", "Je t’adore", "Te quiero", "Amo-te", "Seni çok seviyorum", "Ndiyakuthanda", "Ke a u rata", "Ke a go rata", "Ndza ku rhandza", "Ndi a ni funa", "Nakupenda sana", "Ndagukunda", "Nkwagala", "Nalingi yo", "Dama la nobb", "N b’i fɛ", "Sin jaalladha", "እወድሻለሁ", "Me dɔ wo", "Ou te alofa ia te oe", "Ua here vau ia ’oe", "Hu guaiya hao", "Kuyayki", "Rohayhu", "Munsmawa", "Ayóó’ánííníshní", "ᎬᎨᏳᎢ", "ᑭᓵᑭᐦᐃᑎᐣ", "ᓇᒡᓕᒋᕙᒋᑦ", "Techihhila", "Gizaagi’in", "Kesalul", "Mwen renmen ou", "Mi stimabo", "Mi lobi yu", "Mi laikim yu", "Mi luv yu", "In yaakumech", "Asavakkit", "Nimakupenda", "Te iubesc mult", "Szeretlek nagyon", "Kocham cię bardzo", "Я люблю вас", "Σε λατρεύω", "Ik hou van je", "Jag älskar er", "Minä rakastan sinua"]
// alternate the two lists so both show up even on small screens
const PHRASES = [...new Set(BASE.flatMap((t, i) => [t, MORE[i]]).concat(MORE.slice(BASE.length)).filter(Boolean))]
const BRIGHT = ['#FF2A00', '#FF4D00', '#FF4D00', '#FF7714', '#FF9E2C']
const FONT = "Georgia, 'Times New Roman', 'Noto Serif', serif"
const FADE_OUT_MS = 900

// Classic parametric heart. t = 0 is the top cleft, t = PI the bottom tip.
const heartPoint = (t) => ({
  x: 16 * Math.sin(t) ** 3,
  y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
})

function inside(x, y, poly) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

// Draw each phrase (with its glow) once, so every frame is only drawImage calls.
function makeSprite(text, size, weight, color, dpr) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font = `italic ${weight} ${size}px ${FONT}`
  const spacing = /[\u0590-\u109F\u1780-\u17FF]/.test(text) ? '0px' : `${size * 0.04}px`
  ctx.font = font
  ctx.letterSpacing = spacing
  const textWidth = Math.ceil(ctx.measureText(text).width)
  const w = textWidth + 16
  const h = Math.ceil(size * 1.6) + 16
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
  ctx.font = font
  ctx.letterSpacing = spacing
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 6 * dpr
  ctx.fillText(text, w / 2, h / 2)
  return { canvas, w, h, textWidth }
}

function buildLayout(width, height, dpr, duration) {
  const scale = Math.min((width * 0.99) / 32, (height * 0.94) / 30)
  const cx = width / 2
  const top = height / 2 - 2.5 * scale // the curve spans y from -12 to 17
  const N = 1440
  const outline = Array.from({ length: N }, (_, i) => {
    const p = heartPoint((i / N) * Math.PI * 2)
    return { x: cx + p.x * scale, y: top + p.y * scale }
  })
  const size = Math.max(6.5, Math.min(13, scale * 0.56))
  const h = size * 1.15 // height of one line
  const gap = size * 0.28
  const cache = new Map()
  const sprite = (text, n) => {
    const color = BRIGHT[n % BRIGHT.length]
    const key = text + color
    if (!cache.has(key)) cache.set(key, makeSprite(text, size, 700, color, dpr))
    return cache.get(key)
  }
  let count = 0
  const queue = []
  const refill = () => { if (queue.length < PHRASES.length) queue.push(...PHRASES) }
  const use = (i) => sprite(queue.splice(i, 1)[0], count++)
  const widthOf = (t) => sprite(t, count).textWidth

  // A phrase for a slot of exactly this width, so mirrored slots match.
  const fit = (w) => {
    refill()
    let i = queue.findIndex((t) => widthOf(t) > w * 0.85 && widthOf(t) < w * 1.18)
    if (i < 0) i = queue.findIndex((t) => widthOf(t) <= w * 1.3)
    const item = i < 0 ? sprite('♥', count) : use(i)
    return { w, sprite: item, sx: i < 0 ? 1 : w / item.textWidth }
  }
  const phase = () => Math.random() * 6.28

  // 1. Outline. Work out the right side only, then mirror it to the left.
  const tip = { ...fit(size * 5), x: cx, y: top + 17 * scale - h / 2, f: 1, phase: phase() }
  const right = []
  for (let i = 0; i < N / 2; i++) {
    const p = outline[i]
    const a = outline[(i + N - 1) % N], b = outline[i + 1]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = (b.y - a.y) / length, ny = -(b.x - a.x) / length // outward
    refill()
    const index = queue.findIndex((t) => widthOf(t) <= size * 9)
    if (index < 0) continue
    const w = widthOf(queue[index])
    const x = p.x - (nx * w) / 2, y = p.y - (ny * h) / 2
    const hits = x - w / 2 < cx + gap / 2 || [tip, ...right].some(
      (o) => Math.abs(o.x - x) < (o.w + w) / 2 + 2 && Math.abs(o.y - y) < h * 0.95,
    )
    if (!hits) right.push({ x, y, w, sx: 1, sprite: use(index), f: i / (N / 2), phase: phase() })
  }
  const left = right.map((o) => ({ ...o, ...fit(o.w), x: 2 * cx - o.x }))
  const half = duration * 0.225
  right.forEach((o) => (o.birth = o.f * half))
  tip.birth = half
  left.forEach((o) => (o.birth = half + (1 - o.f) * half))
  const edge = [...right, tip, ...left]

  // Fill from x = from to x = to with natural phrases, lightly stretched.
  const pack = (from, to) => {
    const room = to - from
    const row = []
    let used = -gap
    for (;;) {
      refill()
      const limit = (room - used - gap) * 1.08
      let i = queue.findIndex((t) => widthOf(t) <= limit)
      if (i >= 0 && limit < size * 14) {
        // near the end of a row, take the longest phrase that still fits
        for (let j = i + 1; j < Math.min(queue.length, 90); j++) {
          const w = widthOf(queue[j])
          if (w <= limit && w > widthOf(queue[i])) i = j
        }
      }
      if (i < 0) break
      const next = use(i)
      row.push(next)
      used += next.textWidth + gap
    }
    if (!row.length) return room > size * 0.7 ? [{ ...fit(room), x: from + room / 2 }] : []
    const sx = Math.min(1.25, room / used)
    const spare = (room - used * sx) / (row.length + 1)
    let at = from + spare
    return row.map((item) => {
      const w = item.textWidth * sx
      const slot = { x: at + w / 2, w, sx, sprite: item }
      at += w + gap * sx + spare
      return slot
    })
  }

  // 2. Inside: rows from the top. Every slot has a twin on the other side.
  const rows = []
  for (let y = top - 12 * scale + h; y < tip.y - h * 0.5; y += h) {
    const blocked = edge.filter((o) => Math.abs(o.y - y) < h * 0.8)
    const clear = (x) =>
      inside(x, y - h * 0.4, outline) &&
      inside(x, y + h * 0.4, outline) &&
      !blocked.some((o) => Math.abs(o.x - x) < o.w / 2 + gap)
    const spans = []
    let from = null
    for (let x = cx + 0.5; x <= cx + 16 * scale + 3; x += 1) {
      const ok = clear(x)
      if (ok && from === null) from = x
      if (!ok && from !== null) { spans.push([from, x]); from = null }
    }
    const row = []
    for (let [start, end] of spans) {
      if (start < cx + 2) { // this span crosses the middle
        const reach = end - cx
        const centre = fit(reach < size * 5 ? reach * 1.9 : size * (3 + Math.random() * 3))
        row.push({ ...centre, x: cx })
        start = cx + centre.w / 2 + gap
        if (end - start < size * 0.7) continue
      }
      for (const slot of pack(start, end)) {
        row.push(slot, { ...slot, ...fit(slot.w), x: 2 * cx - slot.x })
      }
    }
    row.sort((m, n) => m.x - n.x)
    const twins = new Map()
    for (const o of row) {
      const key = Math.round(Math.abs(o.x - cx))
      if (!twins.has(key)) twins.set(key, phase())
      rows.push({ ...o, y, phase: twins.get(key) })
    }
  }
  // Row phrases that sit on the border, including the whole bottom point,
  // belong to the outline: draw them during the outline sweep, not afterwards.
  const inner = []
  for (const item of rows) {
    const x = cx + Math.abs(item.x - cx)
    let near = Infinity, at = 0
    for (let i = 0; i <= N / 2; i++) {
      const p = outline[i]
      const d = Math.hypot(Math.max(0, Math.abs(p.x - x) - item.w / 2), p.y - item.y)
      if (d < near) { near = d; at = i }
    }
    if (near > h * 1.1 && item.y < tip.y - h * 4.5) { inner.push(item); continue }
    const f = at / (N / 2)
    item.birth = item.x >= cx - 1 ? f * half : half + (1 - f) * half
  }
  // the centre starts only after the outline has fully appeared
  const start = half * 2 + 0.3
  inner.forEach((item, i) => {
    item.birth = start + (i / inner.length) * (duration - start - 1.1)
  })
  return { items: [...edge, ...rows], cx, cy: height / 2 }
}

export default function HeartLoader({ duration = 14, onExited }) {
  const canvasRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let layout, frame, resizeTimer, width, height
    const start = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layout = buildLayout(width, height, dpr, duration)
    }

    const draw = (now) => {
      const time = (now - start) / 1000
      if (still || time >= duration) setReady(true)
      const beat = still ? 1 : 1 + Math.sin(time * 2.2) * 0.012
      const { items, cx, cy } = layout

      ctx.clearRect(0, 0, width, height)
      for (const item of items) {
        const progress = still ? 1 : Math.min(1, Math.max(0, (time - item.birth) / 1.1))
        if (!progress) continue
        const ease = 1 - (1 - progress) ** 3
        const bob = still ? 0 : Math.sin(time * 2.2 + item.phase)
        const x = cx + (item.x - cx) * beat
        const y = cy + (item.y - cy) * beat + bob + (1 - ease) * 10
        const grow = 0.6 + 0.4 * ease
        const { canvas: image, w, h } = item.sprite
        const dw = w * item.sx * grow, dh = h * grow
        ctx.globalAlpha = ease
        ctx.drawImage(image, x - dw / 2, y - dh / 2, dw, dh)
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }

    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(resize, 150)
    }

    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener('resize', onResize)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.body.style.overflow = previousOverflow
    }
  }, [duration])

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => onExited?.(), FADE_OUT_MS)
    return () => clearTimeout(timer)
  }, [leaving]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-black transition-opacity ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      style={{ transitionDuration: `${FADE_OUT_MS}ms` }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle,#2a0500_0%,transparent_60%)]" />
      <canvas ref={canvasRef} className="relative block h-full w-full" />
      {ready && (
        <button
          type="button"
          onClick={() => setLeaving(true)}
          aria-label="Tap to open"
          className="absolute inset-0 grid w-full cursor-pointer place-items-center"
        >
          <span className="animate-pulse rounded-full bg-orange-200 px-6 py-2 font-serif text-xl font-bold italic text-red-700 shadow-[0_0_30px_#FF4D00]">
            Tap
          </span>
        </button>
      )}
    </div>
  )
}