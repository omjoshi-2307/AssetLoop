import { useSyncExternalStore } from 'react'
import { EMPTY_STATE, type AssetLoopState } from './domain'
import { fetchSharedAssets } from './api'

const STORAGE_KEY = 'assetloop.workspace.v1'
const CHANGE_EVENT = 'assetloop:workspace-change'

function readState(): AssetLoopState {
  if (typeof window === 'undefined') return EMPTY_STATE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_STATE
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return EMPTY_STATE
    const candidate = parsed as Partial<AssetLoopState>
    return {
      assets: Array.isArray(candidate.assets) ? candidate.assets : [],
      requirements: Array.isArray(candidate.requirements) ? candidate.requirements : [],
      requests: Array.isArray(candidate.requests) ? candidate.requests : [],
      bookings: Array.isArray(candidate.bookings) ? candidate.bookings : [],
    }
  } catch {
    return EMPTY_STATE
  }
}

let snapshot = readState()
let backendStatus: 'idle' | 'loading' | 'ready' | 'error' = 'idle'

function notify(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function saveWorkspaceState(next: AssetLoopState): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      throw new Error('This browser could not save AssetLoop data. Check available local storage and try again.')
    }
  }
  snapshot = next
  notify()
}

export function updateWorkspaceState(updater: (current: AssetLoopState) => AssetLoopState): void {
  saveWorkspaceState(updater(snapshot))
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined
  const handleStorage = () => {
    snapshot = readState()
    callback()
  }
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', handleStorage)
  }
}

export function useWorkspaceBackendStatus(): typeof backendStatus {
  return useSyncExternalStore(subscribe, () => backendStatus, () => 'idle')
}

export async function hydrateWorkspaceAssets(): Promise<void> {
  backendStatus = 'loading'
  notify()
  try {
    const sharedAssets = await fetchSharedAssets()
    const localDrafts = snapshot.assets.filter((asset) => asset.storageScope !== 'shared')
    saveWorkspaceState({ ...snapshot, assets: [...sharedAssets, ...localDrafts] })
    backendStatus = 'ready'
    notify()
  } catch (error) {
    backendStatus = 'error'
    notify()
    throw error
  }
}

export function useWorkspaceState(): AssetLoopState {
  return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY_STATE)
}
