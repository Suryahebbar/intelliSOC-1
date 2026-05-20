import { useContext } from 'react'
import { SOCContext } from './SOCContext'

export function useSOC() {
  const ctx = useContext(SOCContext)
  if (!ctx) throw new Error('useSOC must be used inside SOCProvider')
  return ctx
}