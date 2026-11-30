import { SettingsPage, Slot, Store, type Context, type Persisted, type PluginIconName } from "@opencode/plugin/gui"
import { Schema } from "effect"
import { createEffect, createMemo, createSignal, on, onCleanup, untrack } from "solid-js"

const PANE_ROW = "[data-pane-row]"
const MARKER = "data-oc-side-width-linked"
const WIDTH_PROPERTY = "--oc-linked-side-width"
const MIN_CHAT = 400
const MIN_SIDE = 320
const PANE_GAP = 8
const KEY_STEP = 24

const schema = Schema.Struct({ linkedByDefault: Schema.Boolean, width: Schema.NullOr(Schema.Finite) })
const sessionSchema = Schema.Struct({ linked: Schema.NullOr(Schema.Boolean) })

export const sideWidthStore = Store.global(schema, { linkedByDefault: true, width: null })
export const unlockedIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="9" height="6.5" rx="1.25"/><path d="M5.5 7V4.8a2.5 2.5 0 0 1 4.8-1M8 9.75v1"/></svg>'

export const sideWidthCopy = {
  en: {
    sideWidth: "Right sidebar width",
    sideDefault: "Link right sidebar widths by default",
    sideDefaultDescription: "Sessions without their own choice use the shared width. The lock in the right sidebar changes only that session.",
    sideLinked: "Right sidebar width linked · Click to unlink this session",
    sideUnlinked: "Right sidebar width independent · Click to link this session",
    sideResize: "Resize the shared right sidebar width",
  },
  zh: {
    sideWidth: "右侧栏宽度",
    sideDefault: "默认联动右侧栏宽度",
    sideDefaultDescription: "未单独设置的会话使用共享宽度。右侧栏的锁按钮只切换当前会话。",
    sideLinked: "右侧栏宽度已联动 · 点击仅解锁当前会话",
    sideUnlinked: "右侧栏宽度独立 · 点击让当前会话重新联动",
    sideResize: "调整右侧栏共享宽度",
  },
  zht: {
    sideWidth: "右側欄寬度",
    sideDefault: "預設連動右側欄寬度",
    sideDefaultDescription: "未個別設定的工作階段使用共用寬度。右側欄的鎖按鈕只切換目前的工作階段。",
    sideLinked: "右側欄寬度已連動 · 點擊只解鎖目前的工作階段",
    sideUnlinked: "右側欄寬度獨立 · 點擊讓目前的工作階段重新連動",
    sideResize: "調整右側欄共用寬度",
  },
}

type SidePreference = Persisted<typeof schema.Type, typeof schema.Type>

function mountDivider(row: HTMLElement, chat: HTMLElement, side: HTMLElement, actions: HTMLElement, preference: SidePreference, label: () => string) {
  const review = actions.closest("#review-panel")
  if (!review || !side.contains(review)) return

  const handle = document.createElement("div")
  handle.className = "oc-side-width-divider"
  handle.setAttribute("data-component", "resize-handle")
  handle.setAttribute("data-direction", "horizontal")
  handle.setAttribute("data-prevent-autofocus", "")
  handle.setAttribute("role", "separator")
  handle.setAttribute("aria-orientation", "vertical")
  handle.setAttribute("aria-valuemin", String(MIN_SIDE))
  handle.tabIndex = 0
  chat.append(handle)

  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const desktop = window.matchMedia("(min-width: 768px)")
  let drag: { pointer: number; x: number; width: number; direction: number } | undefined
  const maximum = () => row.clientWidth - PANE_GAP - MIN_CHAT
  const clamp = (width: number) => Math.min(maximum(), Math.max(MIN_SIDE, Math.round(width)))
  const available = () => desktop.matches && maximum() > MIN_SIDE && side.classList.contains("flex-1") &&
    review.getAttribute("aria-hidden") === "false" &&
    // OpenCode hides its toggle while the side panel's width animation is running.
    !!actions.querySelector('[data-slot="session-review-panel-toggle"]:not(.invisible)')

  function show(width: number) {
    row.style.setProperty(WIDTH_PROPERTY, `${width}px`)
    handle.setAttribute("aria-valuemax", String(maximum()))
    handle.setAttribute("aria-valuenow", String(width))
    row.setAttribute(MARKER, "")
  }

  function refresh() {
    if (!available()) {
      row.removeAttribute(MARKER)
      finish()
      return
    }
    if (drag) return
    const saved = preference.value.width
    const width = clamp(saved ?? side.clientWidth)
    show(width)
    if (saved === null) {
      preference.update((draft) => { draft.width ??= width })
    }
  }

  function finish(x?: number) {
    if (!drag) return
    const gesture = drag
    drag = undefined
    handle.removeAttribute("data-dragging")
    if (handle.hasPointerCapture(gesture.pointer)) handle.releasePointerCapture(gesture.pointer)
    if (x !== undefined && available()) {
      const width = clamp(gesture.width + gesture.direction * (x - gesture.x))
      if (width !== gesture.width) preference.update((draft) => { draft.width = width })
    }
    refresh()
  }

  const direction = () => getComputedStyle(row).direction === "rtl" ? 1 : -1
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag || !row.hasAttribute(MARKER)) return
    event.preventDefault()
    event.stopPropagation()
    handle.setPointerCapture(event.pointerId)
    drag = { pointer: event.pointerId, x: event.clientX, width: side.clientWidth, direction: direction() }
    handle.setAttribute("data-dragging", "")
  }, options)
  window.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.pointer) return
    if (!(event.buttons & 1) || !available()) { finish(); return }
    show(clamp(drag.width + drag.direction * (event.clientX - drag.x)))
  }, { ...options, capture: true })
  window.addEventListener("pointerup", (event) => {
    if (event.pointerId === drag?.pointer) finish(event.clientX)
  }, { ...options, capture: true })
  window.addEventListener("pointercancel", (event) => {
    if (event.pointerId === drag?.pointer) finish()
  }, { ...options, capture: true })
  handle.addEventListener("keydown", (event) => {
    if (drag) return
    const current = side.clientWidth
    let width: number
    switch (event.key) {
      case "ArrowLeft": width = clamp(current - direction() * KEY_STEP); break
      case "ArrowRight": width = clamp(current + direction() * KEY_STEP); break
      case "Home": width = MIN_SIDE; break
      case "End": width = maximum(); break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    if (width !== current) preference.update((draft) => { draft.width = width })
  }, options)
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !drag) return
    event.preventDefault()
    event.stopPropagation()
    finish()
  }, { ...options, capture: true })
  window.addEventListener("blur", () => finish(), options)
  desktop.addEventListener("change", refresh, options)
  const resize = new ResizeObserver(refresh)
  resize.observe(row)
  const visibility = new MutationObserver(refresh)
  visibility.observe(side, { attributeFilter: ["class"] })
  visibility.observe(review, { attributeFilter: ["aria-hidden"] })
  visibility.observe(actions, { attributeFilter: ["class"], childList: true, subtree: true })

  createEffect(() => {
    handle.setAttribute("aria-label", label())
    preference.value.width
    untrack(refresh)
  })
  onCleanup(() => {
    listeners.abort()
    resize.disconnect()
    visibility.disconnect()
    handle.remove()
    row.removeAttribute(MARKER)
    row.style.removeProperty(WIDTH_PROPERTY)
  })
}

export function addSideWidth(ctx: Context, preference: SidePreference, unlocked: PluginIconName) {
  ctx.add(SettingsPage, {
    id: "right-sidebar-width",
    page: "general",
    get title() { return ctx.t("sideWidth") },
    get entries() { return [{ id: "linked-by-default", title: ctx.t("sideDefault") }] },
    render() {
      return (
        <ctx.ui.SettingsSection title={ctx.t("sideWidth")}>
          <ctx.ui.SettingsRow id="linked-by-default" title={ctx.t("sideDefault")} description={ctx.t("sideDefaultDescription")}>
            <ctx.ui.Switch label={ctx.t("sideDefault")} checked={preference.value.linkedByDefault}
              onChange={(checked) => preference.update((draft) => { draft.linkedByDefault = checked })} />
          </ctx.ui.SettingsRow>
        </ctx.ui.SettingsSection>
      )
    },
  })

  ctx.add(Slot, {
    at: "session.panel.end",
    render(input) {
      const [anchor, setAnchor] = createSignal<HTMLElement>()
      const sessionPreference = createMemo(on(() => input.session.key, () => ctx.storage.store("side-width", {
        scope: { session: input.session }, schema: sessionSchema, initial: { linked: null },
      })))
      const linked = createMemo(() => sessionPreference().value?.linked ?? preference.value.linkedByDefault)
      const label = () => ctx.t(linked() ? "sideLinked" : "sideUnlinked")

      createEffect(on([anchor, sessionPreference, () => sessionPreference().ready(), linked], ([node, , ready, enabled]) => {
        if (!node || !ready || !enabled) return
        // This slot lives in the native side region. Scope the divider to that session's pane row.
        const row = node.closest<HTMLElement>(PANE_ROW)
       const chat = row?.querySelector<HTMLElement>(':scope > [data-slot="session-chat-panel"]')
       const side = row?.querySelector<HTMLElement>(':scope > [data-slot="session-side-panel-presence"]')
       const actions = node.closest<HTMLElement>('[data-slot="session-side-panel-actions"]')
       if (row && chat && actions && side?.contains(actions)) mountDivider(row, chat, side, actions, preference, () => ctx.t("sideResize"))
      }))

      return (
        <span class="oc-side-width-toggle" ref={setAnchor}>
          <ctx.ui.Tooltip value={label()}>
            <ctx.ui.IconButton size="small" icon={linked() ? "lock" : unlocked} label={label()}
              disabled={!sessionPreference().ready()} pressed={linked()}
              onClick={() => sessionPreference().set({ linked: !linked() })} />
          </ctx.ui.Tooltip>
        </span>
      )
    },
  })
}
