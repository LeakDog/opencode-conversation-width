import { Plugin, Store, Style } from "@opencode/plugin/gui"
import { Schema } from "effect"
import { createEffect } from "solid-js"
import { addSideWidth, sideWidthCopy, sideWidthStore, unlockedIcon } from "./side-width"
import css from "./width.css?inline"

const CHAT_PANEL = '[data-slot="session-chat-panel"]'
const TIMELINE = '[data-slot="session-timeline-scroll"]'
const VIEWPORT = ":scope > .scroll-view__viewport"
const WIDTH_PROPERTY = "--oc-conversation-width"
const OVERRIDE_ATTRIBUTE = "data-oc-conversation-width-custom"
const MIN_WIDTH = 488
const EDGE_BUDGET = 104
const KEY_STEP = 24

type Edge = "left" | "right"

interface Preference {
  read(): number | null
  write(width: number | null): void
  label(edge: Edge): string
}

function mountHandles(panel: HTMLElement, timeline: HTMLElement, viewport: HTMLElement, parent: HTMLElement, preference: Preference) {
  const controls = document.createElement("div")
  controls.className = "oc-conversation-width-controls"
  controls.hidden = true

  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const desktop = window.matchMedia("(min-width: 768px)")
  let maximum = 0
  let current = MIN_WIDTH
  let frame = 0
  let drag: { handle: HTMLElement; pointer: number; origin: number; latest: number; start: number; direction: number } | undefined

  const clamp = (width: number) => Math.min(maximum, Math.max(MIN_WIDTH, Math.round(width)))

  function showWidth(width: number, custom: boolean) {
    current = clamp(width)
    controls.toggleAttribute("data-tight", viewport.clientWidth - current < 56)
    panel.style.setProperty(WIDTH_PROPERTY, `${current}px`)
    panel.toggleAttribute(OVERRIDE_ATTRIBUTE, custom)
    for (const handle of controls.children) {
      handle.setAttribute("aria-valuemax", String(maximum))
      handle.setAttribute("aria-valuenow", String(current))
    }
  }

  function finishDrag(commitAt?: number) {
    const gesture = drag
    if (!gesture) return
    drag = undefined
    cancelAnimationFrame(frame)
    frame = 0
    gesture.handle.removeAttribute("data-dragging")
    if (gesture.handle.hasPointerCapture(gesture.pointer)) gesture.handle.releasePointerCapture(gesture.pointer)
    if (commitAt !== undefined) {
      const width = clamp(gesture.start + 2 * gesture.direction * (commitAt - gesture.origin))
      if (width !== gesture.start) preference.write(width)
    }
    refresh()
  }

  function refresh() {
    const available = viewport.clientWidth
    const active = desktop.matches && available > MIN_WIDTH + EDGE_BUDGET
    controls.hidden = !active
    if (!active) {
      finishDrag()
      panel.style.removeProperty(WIDTH_PROPERTY)
      panel.removeAttribute(OVERRIDE_ATTRIBUTE)
      return
    }
    const preset = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--container-session"),
    )
    const nativeWidth = Math.min(available, Number.isFinite(preset) ? preset : 744)
    // Keep OpenCode's preset intact until the user adjusts it, even when it fills the pane.
    maximum = Math.max(nativeWidth, available - EDGE_BUDGET)
    const saved = preference.read()
    showWidth(drag ? current : (saved ?? nativeWidth), drag !== undefined || saved !== null)
  }

  for (const edge of ["left", "right"] as const) {
    const handle = document.createElement("div")
    const direction = edge === "right" ? 1 : -1
    handle.dataset.edge = edge
    handle.setAttribute("data-prevent-autofocus", "")
    handle.tabIndex = 0
    handle.setAttribute("role", "separator")
    handle.setAttribute("aria-orientation", "vertical")
    handle.setAttribute("aria-valuemin", String(MIN_WIDTH))
    controls.append(handle)

    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || drag || controls.hidden) return
      event.preventDefault()
      handle.setPointerCapture(event.pointerId)
      drag = { handle, pointer: event.pointerId, origin: event.clientX, latest: event.clientX, start: current, direction }
      handle.setAttribute("data-dragging", "")
    }, options)

    handle.addEventListener("pointermove", (event) => {
      handle.style.setProperty("--oc-width-pointer-y", `${event.clientY - handle.getBoundingClientRect().top}px`)
      if (!drag || event.pointerId !== drag.pointer) return
      drag.latest = event.clientX
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (drag) showWidth(drag.start + 2 * drag.direction * (drag.latest - drag.origin), true)
      })
    }, options)

    handle.addEventListener("pointerup", (event) => {
      if (event.pointerId === drag?.pointer) finishDrag(event.clientX)
    }, options)
    for (const eventName of ["pointercancel", "lostpointercapture"] as const) {
      handle.addEventListener(eventName, (event) => {
        if (event.pointerId === drag?.pointer) finishDrag()
      }, options)
    }

    function reset() {
      finishDrag()
      preference.write(null)
      refresh()
    }

    handle.addEventListener("dblclick", reset, options)
    handle.addEventListener("keydown", (event) => {
      let width: number
      switch (event.key) {
        case "ArrowLeft": width = clamp(current - direction * KEY_STEP); break
        case "ArrowRight": width = clamp(current + direction * KEY_STEP); break
        case "Home": width = MIN_WIDTH; break
        case "End": width = maximum; break
        case "Enter": reset(); width = current; break
        default: return
      }
      event.preventDefault()
      event.stopPropagation()
      if (width === current || drag) return
      preference.write(width)
      refresh()
    }, options)

    handle.addEventListener("wheel", (event) => {
      if (event.ctrlKey || !event.deltaY) return
      event.preventDefault()
      const lineHeight = Number.parseFloat(getComputedStyle(viewport).lineHeight) || 16
      const unit = event.deltaMode === 1 ? lineHeight : event.deltaMode === 2 ? viewport.clientHeight : 1
      // Notify the host's follow-to-bottom logic before forwarding the actual scroll.
      viewport.dispatchEvent(new WheelEvent("wheel", { deltaY: event.deltaY, deltaMode: event.deltaMode }))
      viewport.scrollBy({ top: event.deltaY * unit, behavior: "instant" })
    }, { ...options, passive: false })
  }

  const resize = new ResizeObserver(refresh)
  resize.observe(viewport)
  desktop.addEventListener("change", refresh, options)
  window.addEventListener("blur", () => finishDrag(), options)
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !drag) return
    event.preventDefault()
    event.stopPropagation()
    finishDrag()
  }, { ...options, capture: true })
  timeline.after(controls)
  refresh()

  return {
    controls,
    panel,
    parent,
    viewport,
    refresh,
    updateLabels() {
      for (const handle of controls.querySelectorAll<HTMLElement>("[data-edge]")) {
        const label = preference.label(handle.dataset.edge === "left" ? "left" : "right")
        handle.setAttribute("aria-label", label)
        handle.title = label
      }
    },
    remove() {
      listeners.abort()
      resize.disconnect()
      finishDrag()
      controls.remove()
      panel.style.removeProperty(WIDTH_PROPERTY)
      panel.removeAttribute(OVERRIDE_ATTRIBUTE)
    },
  }
}

export default Plugin.define({
  i18n: {
    en: { ...sideWidthCopy.en, left: "Resize conversation from the left", right: "Resize conversation from the right" },
    zh: { ...sideWidthCopy.zh, left: "从左侧拖动调整对话宽度", right: "从右侧拖动调整对话宽度" },
    zht: { ...sideWidthCopy.zht, left: "從左側拖曳調整對話寬度", right: "從右側拖曳調整對話寬度" },
  },
  icons: { unlocked: unlockedIcon },
  stores: {
    preferences: Store.global(Schema.Struct({ width: Schema.NullOr(Schema.Finite) }), { width: null }),
    sideWidth: sideWidthStore,
  },
  setup(ctx) {
    ctx.add(Style, css)
    addSideWidth(ctx, ctx.stores.sideWidth, ctx.icons.unlocked)
    const preference: Preference = {
      read: () => ctx.stores.preferences.value.width,
      write: (width) => ctx.stores.preferences.set({ width }),
      label: (edge) => ctx.t(edge),
    }
    const mounted = new Map<HTMLElement, ReturnType<typeof mountHandles>>()

    function syncTimelines() {
      for (const [timeline, handles] of mounted) {
        if (timeline.isConnected && timeline.parentElement === handles.parent &&
            handles.controls.parentElement === handles.parent && timeline.closest(CHAT_PANEL) === handles.panel &&
            timeline.querySelector(VIEWPORT) === handles.viewport) continue
        handles.remove()
        mounted.delete(timeline)
      }
      for (const timeline of document.querySelectorAll<HTMLElement>(`${CHAT_PANEL} ${TIMELINE}`)) {
        if (mounted.has(timeline)) continue
        const panel = timeline.closest<HTMLElement>(CHAT_PANEL)
        const viewport = timeline.querySelector<HTMLElement>(VIEWPORT)
        const parent = timeline.parentElement
        if (!panel || !viewport || !parent) continue
        const handles = mountHandles(panel, timeline, viewport, parent, preference)
        mounted.set(timeline, handles)
        handles.updateLabels()
      }
    }

    // Timeline rows stream and remount independently. Only look for new controls when the timeline itself changes.
    const observer = new MutationObserver((records) => {
      const changed = records.some((record) => record.type === "childList" && (
        record.target instanceof HTMLElement && record.target.matches(TIMELINE) ||
        [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && (
          node.matches(`${TIMELINE}, .oc-conversation-width-controls`) || node.querySelector(TIMELINE) !== null
        ))
      ))
      if (changed) syncTimelines()
      if (records.some((record) => record.type === "attributes")) {
        for (const handles of mounted.values()) handles.refresh()
      }
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-timeline-width"] })
    observer.observe(document.body, { childList: true, subtree: true })
    syncTimelines()

    createEffect(() => {
      preference.read()
      preference.label("left")
      for (const handles of mounted.values()) {
        handles.refresh()
        handles.updateLabels()
      }
    })

    return () => {
      observer.disconnect()
      for (const handles of mounted.values()) handles.remove()
      mounted.clear()
    }
  },
})
