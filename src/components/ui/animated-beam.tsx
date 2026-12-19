import { useRef, useState } from "react"

export default function AnimatedBeam() {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const ry = Math.max(-10, Math.min(10, x / 10))
    const rx = Math.max(-10, Math.min(10, -y / 10))
    setTilt({ rx, ry })
  }

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 })
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-64 flex items-center justify-center"
    >
      <div
        style={{
          transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 180ms ease-out",
        }}
        className="relative w-48 h-48 rounded-2xl bg-gradient-to-br from-primary to-secondary shadow-2xl"
      >
        <div className="absolute inset-0 flex items-center justify-center text-white font-bold text-xl">
          Hover me!
        </div>
      </div>
    </div>
  )
}
