import { createContext, useContext } from 'react'

export const SoundContext = createContext(null)

export function useSound() {
  const ctx = useContext(SoundContext)
  if (!ctx) throw new Error('useSound debe usarse dentro de <SoundProvider>')
  return ctx
}
