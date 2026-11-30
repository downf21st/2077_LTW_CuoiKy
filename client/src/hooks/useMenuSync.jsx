import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getMenu, saveMenu } from '../api'
import {
  createEmptyDays,
  markSaved,
  resetMenu,
  selectMenuDays,
  selectMenuDirty,
  selectMenuStatus,
  selectMenuWeekKey,
  setMenu,
  setMenuError,
  setMenuLoading,
} from '../redux/menuSlice'
import useAuth from './useAuth'

export function resetSyncedMenuUser() {
  // 
}

function extractDays(payload) {
  const source = payload?.data ?? payload?.menu ?? payload
  if (!source || typeof source !== 'object') return createEmptyDays()
  if (source.days && typeof source.days === 'object') return source.days
  return createEmptyDays()
}

export default function useMenuSync() {
  const dispatch = useDispatch()
  const { user } = useAuth()
  const userId = user?.id ?? null

  const days = useSelector(selectMenuDays)
  const weekKey = useSelector(selectMenuWeekKey)
  const status = useSelector(selectMenuStatus)
  const dirty = useSelector(selectMenuDirty)

  const [saveError, setSaveError] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  const stateRef = useRef({ userId, weekKey, days, status, dirty })
  useEffect(() => {
    stateRef.current = { userId, weekKey, days, status, dirty }
  }, [userId, weekKey, days, status, dirty])

  useEffect(() => {
    if (!userId) {
      dispatch(resetMenu())
      return
    }

    if (!weekKey) return

    let cancelled = false
    dispatch(setMenuLoading())

    getMenu(userId, weekKey)
      .then((menu) => {
        if (cancelled) return
        const resolvedWeekKey = menu?.weekKey ?? menu?.data?.weekKey ?? weekKey
        dispatch(
          setMenu({
            days: extractDays(menu),
            weekKey: resolvedWeekKey,
          }),
        )
      })
      .catch(() => {
        if (cancelled) return
        dispatch(setMenuError())
      })

    return () => {
      cancelled = true
    }
  }, [userId, weekKey, reloadTick, dispatch])

  useEffect(() => {
    if (!userId || !weekKey || !dirty) return
    if (status === 'loading' || status === 'error') return

    const targetUserId = userId
    const targetWeekKey = weekKey
    const targetDays = days

    let cancelled = false
    const timer = setTimeout(() => {
      saveMenu(targetUserId, targetWeekKey, targetDays)
        .then(() => {
          if (cancelled) return
          setSaveError(null)
          dispatch(markSaved())
        })
        .catch(() => {
          if (cancelled) return
          setSaveError('Chưa lưu được thực đơn')
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [userId, weekKey, days, dirty, status, dispatch])

  useEffect(() => {
    return () => {
      const s = stateRef.current
      if (!s.userId || !s.weekKey || !s.dirty) return
      if (s.status === 'loading' || s.status === 'error') return
      saveMenu(s.userId, s.weekKey, s.days).catch(() => {})
    }
  }, [userId, weekKey])

  const retrySave = useCallback(() => {
    if (!userId || !dirty || !weekKey) return
    saveMenu(userId, weekKey, days)
      .then(() => {
        setSaveError(null)
        dispatch(markSaved())
      })
      .catch(() => {
        setSaveError('Chưa lưu được thực đơn')
      })
  }, [userId, dirty, days, weekKey, dispatch])

  const retryLoad = useCallback(() => {
    setReloadTick((n) => n + 1)
  }, [])

  return { saveError, retrySave, retryLoad }
}
