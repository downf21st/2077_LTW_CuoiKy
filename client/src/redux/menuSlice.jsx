import { createSlice, createSelector } from '@reduxjs/toolkit'
import { mergeIngredients, getWeekStartKey } from '../utils/weeklyMenuHelper'

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
export const MEAL_KEYS = ['breakfast', 'lunch', 'dinner']

export const DAY_LABELS = {
  mon: 'Thứ 2',
  tue: 'Thứ 3',
  wed: 'Thứ 4',
  thu: 'Thứ 5',
  fri: 'Thứ 6',
  sat: 'Thứ 7',
  sun: 'Chủ nhật',
}
export const MEAL_LABELS = {
  breakfast: 'Sáng',
  lunch: 'Trưa',
  dinner: 'Tối',
}

export function createEmptyDays() {
  return Object.fromEntries(
    DAY_KEYS.map((day) => [day, { breakfast: [], lunch: [], dinner: [] }]),
  )
}

const cloneDays = (days) =>
  Object.fromEntries(
    DAY_KEYS.map((day) => [
      day,
      Object.fromEntries(
        MEAL_KEYS.map((meal) => [
          meal,
          Array.isArray(days?.[day]?.[meal])
            ? days[day][meal].map((item) => ({ ...item }))
            : [],
        ]),
      ),
    ]),
  )

const newUid = () =>
  crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

const defaultWeekKey = getWeekStartKey(0)

const initialState = {
  days: createEmptyDays(),
  byWeek: {},
  weekKey: defaultWeekKey,
  status: 'idle',
  dirty: false,
}

function syncCurrentCache(state) {
  if (state.weekKey) {
    state.byWeek[state.weekKey] = cloneDays(state.days)
  }
}

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setMenuLoading(state) {
      state.status = 'loading'
    },
    setMenuError(state) {
      state.status = 'error'
    },
    setWeekKey(state, action) {
      const weekKey = action.payload
      if (!weekKey || state.weekKey === weekKey) return

      syncCurrentCache(state)
      state.weekKey = weekKey

      if (state.byWeek[weekKey]) {
        state.days = cloneDays(state.byWeek[weekKey])
        state.status = 'ready'
      } else {
        state.days = createEmptyDays()
        state.status = 'loading'
      }
      state.dirty = false
    },
    setMenu(state, action) {
      const { days, weekKey } = action.payload || {}
      const targetWeekKey = weekKey || state.weekKey || defaultWeekKey
      const normalizedDays = cloneDays(days)

      state.byWeek[targetWeekKey] = normalizedDays

      if (weekKey && state.weekKey && weekKey !== state.weekKey) {
        return
      }

      if (state.dirty) {
        state.status = 'ready'
        return
      }

      state.days = normalizedDays
      if (weekKey) {
        state.weekKey = weekKey
      }
      state.status = 'ready'
      state.dirty = false
    },
    addRecipeToSlot: {
      reducer(state, action) {
        const { day, meal, item } = action.payload
        if (!state.days[day]?.[meal]) return
        state.days[day][meal].push(item)
        state.status = 'ready'
        state.dirty = true
        syncCurrentCache(state)
      },
      prepare({ day, meal, recipe }) {
        return {
          payload: {
            day,
            meal,
            item: {
              uid: newUid(),
              recipeId: recipe.id ?? recipe._id,
              title: recipe.title,
              image: recipe.image ?? '',
              ingredients: (recipe.ingredients ?? []).map((ing) => ({
                name: ing.name,
                quantity: ing.quantity,
                unit: ing.unit,
              })),
            },
          },
        }
      },
    },
    removeRecipeFromSlot(state, action) {
      const { day, meal, uid } = action.payload
      if (!state.days[day]?.[meal]) return
      state.days[day][meal] = state.days[day][meal].filter(
        (item) => item.uid !== uid,
      )
      state.dirty = true
      syncCurrentCache(state)
    },
    moveRecipe(state, action) {
      const { from, to } = action.payload
      const source = state.days[from.day]?.[from.meal]
      const target = state.days[to.day]?.[to.meal]
      if (!source || !target) return
      const index = source.findIndex((item) => item.uid === from.uid)
      if (index === -1) return
      const [moved] = source.splice(index, 1)
      target.push(moved)
      state.dirty = true
      syncCurrentCache(state)
    },
    clearMenu(state) {
      state.days = createEmptyDays()
      state.dirty = true
      syncCurrentCache(state)
    },
    resetMenu() {
      return {
        days: createEmptyDays(),
        byWeek: {},
        weekKey: getWeekStartKey(0),
        status: 'idle',
        dirty: false,
      }
    },
    markSaved(state) {
      state.dirty = false
      syncCurrentCache(state)
    },
  },
})

export const {
  setMenuLoading,
  setMenuError,
  setWeekKey,
  setMenu,
  addRecipeToSlot,
  removeRecipeFromSlot,
  moveRecipe,
  clearMenu,
  resetMenu,
  markSaved,
} = menuSlice.actions

export const selectMenuDays = (state) => state.menu.days
export const selectMenuWeekKey = (state) => state.menu.weekKey
export const selectMenuStatus = (state) => state.menu.status
export const selectMenuDirty = (state) => state.menu.dirty
export const selectSlotItems = (day, meal) => (state) =>
  state.menu.days?.[day]?.[meal] ?? []
export const selectMenuItemCount = (state) =>
  DAY_KEYS.reduce(
    (total, day) =>
      total +
      MEAL_KEYS.reduce(
        (sum, meal) => sum + (state.menu.days?.[day]?.[meal]?.length ?? 0),
        0,
      ),
    0,
  )

export const selectShoppingList = createSelector(selectMenuDays, mergeIngredients)
export default menuSlice.reducer