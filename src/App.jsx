import { useState } from 'react'
import HeartLoader from './components/HeartLoader.jsx'

export default function App() {
  const [showLoader, setShowLoader] = useState(true)

  return (
    <>
      {/* Your birthday website goes here */}
      <main className="grid min-h-dvh place-items-center bg-black text-white">
        <h1 className="text-4xl font-semibold gap-1">GUUU KHAAAAAA</h1>
      </main>

      {showLoader && <HeartLoader duration={14} onExited={() => setShowLoader(false)} />}
    </>
  )
}