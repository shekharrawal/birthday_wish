import { useState } from 'react'
import HeartLoader from './components/HeartLoader.jsx'
import Home from './components/home.jsx'

export default function App() {
  const [opened, setOpened] = useState(false)
  const [showLoader, setShowLoader] = useState(true)

  return (
    <div className="fixed inset-0 bg-black">
      {/* Home starts underneath while the heart fades away: a true crossfade */}
      {opened && <Home name="GUUU KHAAAAAA" />}
      {showLoader && (
        // the only button inside the loader is "Tap"
        <div onClick={(e) => e.target.closest('button') && setOpened(true)}>
          <HeartLoader duration={14} onExited={() => setShowLoader(false)} />
        </div>
      )}
    </div>
  )
}