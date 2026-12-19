/* eslint-disable */
// Originkit preset `custom-style` — props baked into the default export.
import * as React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
const useIsStaticRenderer = () => false
import {
    motion,
    useMotionValue,
    useSpring,
    useTransform,
    animate,
    type SpringOptions,
} from "framer-motion"

/**
 * UserCursor — a custom cursor follower that replaces the OS cursor inside
 * its surface. An arrow glyph tracks the pointer with spring physics; a
 * colored label pill trails behind on a laggier spring, rocking with motion
 * and scaling while pressed.
 *
 * The host is a relative container with `overflow: hidden`; the cursor shows
 * while the pointer is inside it and the native cursor is hidden there. The
 * cursor layer is `pointer-events: none` so clicks pass through. Skipped on
 * coarse-pointer (touch) devices.
 *
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight fixed
 * @framerIntrinsicWidth 200
 * @framerIntrinsicHeight 200
 */
function __OriginkitBase_UserCursor(props: Props) {
    props = { ...COMPONENT_DEFAULTS, ...props }
    const {
        name,
        arrow,
        label,
        color,
        textColor,
        size,
        labelTiltStrength,
        showLabel,
        // Flat offsets (Framer-friendly).
        offsetX,
        offsetY,
        labelOffsetX,
        labelOffsetY,
        labelOffsetUseDefault,
        pressScale,
        classNames,
        // Non-serializable advanced overrides (programmatic only).
        offset: offsetOverride,
        labelOffset: labelOffsetOverride,
        style,
        fullScreen = false,
        desktopOnly = false,
        labelDurationMs,
    } = props

    // Fixed behavior (previously configurable; locked to sensible defaults).
    const hideNativeCursor = true
    const hideOnTouch = true
    const zIndex = 60

    const isStatic = useIsStaticRenderer()

    // --- touch / desktop detection -------------------------------------------
    const [isTouchDevice, setIsTouchDevice] = useState(false)
    const [isDesktop, setIsDesktop] = useState(() => {
        if (!desktopOnly) return true
        if (typeof window === "undefined" || !window.matchMedia) return false
        return window.matchMedia("(min-width: 768px) and (pointer: fine)").matches
    })
    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mql = window.matchMedia("(pointer: coarse)")
        const desktopMql = window.matchMedia("(min-width: 768px) and (pointer: fine)")
        const sync = () => {
            setIsTouchDevice(hideOnTouch ? !!mql.matches : false)
            setIsDesktop(desktopOnly ? !!desktopMql.matches : true)
        }
        sync()
        if (mql.addEventListener) {
            mql.addEventListener("change", sync)
            desktopMql.addEventListener("change", sync)
            return () => {
                mql.removeEventListener("change", sync)
                desktopMql.removeEventListener("change", sync)
            }
        }
        const legacy = mql as MediaQueryList & {
            addListener?: (l: (e: MediaQueryListEvent) => void) => void
            removeListener?: (l: (e: MediaQueryListEvent) => void) => void
        }
        legacy.addListener?.(sync)
        return () => legacy.removeListener?.(sync)
    }, [hideOnTouch, desktopOnly])

    // Toggle global cursor hiding only while active in fullScreen desktop mode.
    useEffect(() => {
        if (!fullScreen || !hideNativeCursor || isStatic || isTouchDevice || !isDesktop) return
        if (typeof document === "undefined") return
        const styleEl = document.createElement("style")
        styleEl.dataset.bucksaveCursor = "true"
        styleEl.textContent = `
          html, body, body * { cursor: none !important; }
          input, textarea, [contenteditable="true"] { cursor: text !important; }
        `
        document.head.appendChild(styleEl)
        return () => {
            styleEl.remove()
        }
    }, [fullScreen, hideNativeCursor, isStatic, isTouchDevice, isDesktop])

    // --- container refs ------------------------------------------------------
    const containerRef = useRef<HTMLDivElement | null>(null)

    // --- visible state (gated by trigger + presence) ------------------------
    // `hovering` = pointer is over the surface (or has moved at least once in
    // fullScreen mode). `pressed` = mouse button is currently down.
    const [hovering, setHovering] = useState(false)
    const [pressed, setPressed] = useState(false)
    const [labelTimedOut, setLabelTimedOut] = useState(false)

    // Auto-hide the name pill after labelDurationMs while keeping the arrow.
    useEffect(() => {
        if (!labelDurationMs || labelDurationMs <= 0) {
            setLabelTimedOut(false)
            return
        }
        setLabelTimedOut(false)
        const timer = window.setTimeout(() => {
            setLabelTimedOut(true)
        }, labelDurationMs)
        return () => window.clearTimeout(timer)
    }, [labelDurationMs, name])

    // Fixed spring configs (good defaults). Arrow is snappier; label trails.
    const arrowSpring = useMemo<SpringOptions>(
        () => ({ stiffness: 380, damping: 32, mass: 0.6 }),
        []
    )
    const labelSpringCfg = useMemo<SpringOptions>(
        () => ({ stiffness: 460, damping: 38, mass: 0.45 }),
        []
    )

    // Resolved offsets. `labelOffsetUseDefault` makes the label offset
    // automatically follow `size`; turn it off to use the explicit numeric
    // labelOffsetX / labelOffsetY values. Programmatic `offsetOverride` /
    // `labelOffsetOverride` win over both.
    const resolvedOffset = useMemo(
        () => ({
            x: offsetOverride?.x ?? offsetX,
            y: offsetOverride?.y ?? offsetY,
        }),
        [offsetOverride?.x, offsetOverride?.y, offsetX, offsetY]
    )

    const resolvedLabelOffset = useMemo(() => {
        if (labelOffsetOverride) {
            return {
                x: labelOffsetOverride.x ?? size * 0.9,
                y: labelOffsetOverride.y ?? size * 0.2 + 6,
            }
        }
        if (labelOffsetUseDefault) {
            return { x: size * 0.72, y: size * 0.42 }
        }
        return { x: labelOffsetX, y: labelOffsetY }
    }, [
        labelOffsetOverride?.x,
        labelOffsetOverride?.y,
        labelOffsetUseDefault,
        labelOffsetX,
        labelOffsetY,
        size,
    ])

    // --- motion values --------------------------------------------------------
    // Raw pointer position (in container-local CSS px, or viewport px when
    // fullScreen). Initialized off-screen so springs don't snap from (0,0)
    // until we have a real reading.
    const mouseX = useMotionValue(-9999)
    const mouseY = useMotionValue(-9999)

    // Spring-smoothed positions. Arrow is snappier, label trails.
    const arrowX = useSpring(mouseX, arrowSpring)
    const arrowY = useSpring(mouseY, arrowSpring)
    const labelX = useSpring(mouseX, labelSpringCfg)
    const labelY = useSpring(mouseY, labelSpringCfg)

    // Press scale (springy bounce on press/release).
    const scaleMV = useMotionValue(1)
    useEffect(() => {
        const controls = animate(scaleMV, pressed ? pressScale : 1, {
            type: "spring",
            stiffness: 500,
            damping: 28,
            mass: 0.5,
        })
        return () => controls.stop()
    }, [pressed, pressScale, scaleMV])

    // Label tilt is derived from velocity magnitude, capped at
    // ±labelTiltStrength, with a small sign tied to horizontal velocity so
    // the pill rocks forward and back as the cursor reverses direction.
    const labelTiltTarget = useMotionValue(0)
    const labelRotation = useSpring(labelTiltTarget, {
        stiffness: 420,
        damping: 36,
        mass: 0.45,
    })

    // Directional arrow rotation: rotates toward the movement vector while
    // moving, then settles cleanly back to normal (0°) when movement pauses.
    const arrowRotateTarget = useMotionValue(0)
    const arrowRotation = useSpring(arrowRotateTarget, {
        stiffness: 340,
        damping: 26,
        mass: 0.45,
    })
    const idleRotateTimerRef = useRef<number | null>(null)

    // --- pointer listeners ---------------------------------------------------
    const lastSampleRef = useRef<{ x: number; y: number; t: number } | null>(
        null
    )

    useEffect(() => {
        if (isStatic || isTouchDevice || !isDesktop) return
        if (typeof window === "undefined") return

        const container = containerRef.current
        // In non-fullScreen mode we *need* a container to anchor the cursor;
        // in fullScreen we listen to window directly.
        if (!fullScreen && !container) return

        const getLocal = (clientX: number, clientY: number) => {
            if (fullScreen) return { x: clientX, y: clientY }
            const rect = container!.getBoundingClientRect()
            return { x: clientX - rect.left, y: clientY - rect.top }
        }

        const onMove = (e: MouseEvent) => {
            const { x, y } = getLocal(e.clientX, e.clientY)

            // Velocity for direction-aware tilt & label rocking.
            const now =
                typeof performance !== "undefined"
                    ? performance.now()
                    : Date.now()
            const last = lastSampleRef.current
            let vx = 0
            let vy = 0
            if (last) {
                const dt = Math.max(1, now - last.t) // ms, avoid div-by-zero
                vx = ((x - last.x) / dt) * 1000 // px/sec
                vy = ((y - last.y) / dt) * 1000
            }
            lastSampleRef.current = { x, y, t: now }

            mouseX.set(x + resolvedOffset.x)
            mouseY.set(y + resolvedOffset.y)

            // Label rock: sign by horizontal velocity, magnitude by overall
            // speed clamped to labelTiltStrength.
            const speed = Math.hypot(vx, vy)
            const norm = Math.min(1, speed / 1500)
            const sign = vx === 0 ? 0 : vx > 0 ? 1 : -1
            labelTiltTarget.set(sign * norm * labelTiltStrength)

            // Arrow points toward direction of travel (tip rests at ≈ -124.7°).
            // Only pivot when moving clearly so tiny tremors stay calm.
            if (speed > 110) {
                const moveDeg = (Math.atan2(vy, vx) * 180) / Math.PI
                let delta = moveDeg + 124.7
                while (delta > 180) delta -= 360
                while (delta < -180) delta += 360
                // Scale slightly by speed so gentle moves ease in softly.
                const weight = Math.min(1, (speed - 110) / 420)
                // Keep rotation relative to current target via shortest arc.
                const current = arrowRotateTarget.get()
                let step = delta * weight - current
                while (step > 180) step -= 360
                while (step < -180) step += 360
                arrowRotateTarget.set(current + step)
            }
            if (idleRotateTimerRef.current !== null) {
                window.clearTimeout(idleRotateTimerRef.current)
            }
            idleRotateTimerRef.current = window.setTimeout(() => {
                // Return smoothly via shortest arc to the nearest 0° (multiple of 360°).
                const current = arrowRotateTarget.get()
                const nearestRest = Math.round(current / 360) * 360
                arrowRotateTarget.set(nearestRest)
                idleRotateTimerRef.current = null
            }, 160)

            if (fullScreen) setHovering(true)
        }

        const onDown = () => setPressed(true)
        const onUp = () => setPressed(false)

        const onEnter = () => setHovering(true)
        const onLeave = () => {
            setHovering(false)
            // Reset velocity sample so re-entering doesn't yield a huge dt.
            lastSampleRef.current = null
            // Settle label tilt and arrow rotation back to neutral on leave.
            labelTiltTarget.set(0)
            if (idleRotateTimerRef.current !== null) {
                window.clearTimeout(idleRotateTimerRef.current)
                idleRotateTimerRef.current = null
            }
            const current = arrowRotateTarget.get()
            arrowRotateTarget.set(Math.round(current / 360) * 360)
        }

        if (fullScreen) {
            window.addEventListener("mousemove", onMove)
            window.addEventListener("mousedown", onDown)
            window.addEventListener("mouseup", onUp)
            document.documentElement.addEventListener("mouseenter", onEnter)
            document.documentElement.addEventListener("mouseleave", onLeave)
        } else {
            const el = container!
            el.addEventListener("mousemove", onMove as EventListener)
            el.addEventListener("mousedown", onDown)
            el.addEventListener("mouseup", onUp)
            el.addEventListener("mouseenter", onEnter)
            el.addEventListener("mouseleave", onLeave)
        }

        return () => {
            if (fullScreen) {
                window.removeEventListener("mousemove", onMove)
                window.removeEventListener("mousedown", onDown)
                window.removeEventListener("mouseup", onUp)
                document.documentElement.removeEventListener("mouseenter", onEnter)
                document.documentElement.removeEventListener("mouseleave", onLeave)
            } else {
                const el = container!
                el.removeEventListener("mousemove", onMove as EventListener)
                el.removeEventListener("mousedown", onDown)
                el.removeEventListener("mouseup", onUp)
                el.removeEventListener("mouseenter", onEnter)
                el.removeEventListener("mouseleave", onLeave)
            }
            if (idleRotateTimerRef.current !== null) {
                window.clearTimeout(idleRotateTimerRef.current)
                idleRotateTimerRef.current = null
            }
            // Make sure we drop a `pressed` flag if we unmount mid-press.
            setPressed(false)
        }
    }, [
        isStatic,
        isTouchDevice,
        isDesktop,
        fullScreen,
        labelTiltStrength,
        resolvedOffset.x,
        resolvedOffset.y,
        mouseX,
        mouseY,
        labelTiltTarget,
        arrowRotateTarget,
    ])

    // --- visibility resolution ----------------------------------------------
    // Visible while the pointer is over the surface. Always visible in the
    // static/canvas render so designers see what they're configuring.
    const visible = useMemo(() => {
        if (isStatic) return true
        if (isTouchDevice) return false
        return hovering
    }, [isStatic, isTouchDevice, hovering])

    // --- static-renderer one-frame setup ------------------------------------
    // Place the arrow at a sensible canvas-visible spot so designers see it
    // without needing to hover. Center-ish of the intrinsic box.
    useEffect(() => {
        if (!isStatic) return
        const el = containerRef.current
        const w = el?.clientWidth ?? 400
        const h = el?.clientHeight ?? 300
        mouseX.set(w * 0.4 + resolvedOffset.x)
        mouseY.set(h * 0.4 + resolvedOffset.y)
        labelTiltTarget.set(0)
        // Force springs to current value to avoid an animation in static.
        arrowX.set(w * 0.4 + resolvedOffset.x)
        arrowY.set(h * 0.4 + resolvedOffset.y)
        labelX.set(w * 0.4 + resolvedOffset.x)
        labelY.set(h * 0.4 + resolvedOffset.y)
    }, [
        isStatic,
        resolvedOffset.x,
        resolvedOffset.y,
        mouseX,
        mouseY,
        labelTiltTarget,
        arrowX,
        arrowY,
        arrowRotation,
        labelX,
        labelY,
    ])

    // --- transform composition ----------------------------------------------
    // Arrow x/y already include `resolvedOffset` (we baked it into mouseX/Y).
    // Label position adds `resolvedLabelOffset` on top.
    const labelTranslateX = useTransform(
        labelX,
        (v) => v + resolvedLabelOffset.x
    )
    const labelTranslateY = useTransform(
        labelY,
        (v) => v + resolvedLabelOffset.y
    )

    // --- arrow content ------------------------------------------------------
    const arrowContent: React.ReactNode = useMemo(() => {
        if (typeof arrow === "function") {
            try {
                return (arrow as (c: string) => React.ReactNode)(color)
            } catch {
                return null
            }
        }
        if (arrow !== undefined && arrow !== null)
            return arrow as React.ReactNode
        // Default macOS-ish cursor pointing up-left, anchored at tip (0,0).
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ display: "block", overflow: "visible" }}
            >
                <path
                    d="M5 3 L23 14 L14 16 L11 24 Z"
                    fill={color}
                    stroke="rgba(0,0,0,0.18)"
                    strokeWidth={0.6}
                    strokeLinejoin="round"
                />
            </svg>
        )
    }, [arrow, color, size])

    // --- label content -------------------------------------------------------
    const labelContent: React.ReactNode = useMemo(() => {
        if (label !== undefined && label !== null) return label
        return (
            <div
                className={classNames?.labelText}
                style={{
                    color: textColor,
                    // Compact tag size scaled with cursor Size (~10.5px at size 31).
                    fontSize: Math.max(7, size * 0.34),
                    lineHeight: 1.05,
                    fontWeight: 600,
                    fontFamily:
                        'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    whiteSpace: "nowrap",
                    letterSpacing: 0.1,
                }}
            >
                {name}
            </div>
        )
    }, [label, name, textColor, size, classNames?.labelText])

    // --- early bail-outs ----------------------------------------------------
    if (isTouchDevice || !isDesktop) return null

    // --- styles --------------------------------------------------------------
    // Bounded host: the pointer target + clipping/anchoring container, fixed
    // 200×200. Native OS cursor hidden inside it.
    const hostStyle: React.CSSProperties = {
        position: "relative",
        width: 200,
        height: 200,
        overflow: "hidden",
        cursor: hideNativeCursor ? "none" : undefined,
        ...style,
    }

    // Cursor-layer style (the element that holds the moving arrow + label).
    const layerStyle: React.CSSProperties = {
        position: fullScreen ? "fixed" : "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex,
        overflow: "hidden",
    }

    const layer = (
        <CursorLayer
            layerStyle={layerStyle}
            visible={visible}
            arrowX={arrowX}
            arrowY={arrowY}
            arrowRotation={arrowRotation}
            labelX={labelTranslateX}
            labelY={labelTranslateY}
            labelRotation={labelRotation}
            scale={scaleMV}
            showLabel={showLabel}
            labelVisible={visible && !labelTimedOut}
            color={color}
            size={size}
            arrowContent={arrowContent}
            labelContent={labelContent}
            classNames={classNames}
        />
    )

    // For fullScreen, portal the cursor layer to document.body so it sits
    // above modals and isn't clipped by transformed ancestors.
    if (fullScreen) {
        if (typeof document === "undefined") return null
        return createPortal(layer, document.body)
    }

    return (
        <>
            <div
                ref={containerRef}
                className={classNames?.root}
                style={hostStyle}
            >
                {layer}
            </div>
        </>
    )
}

// -----------------------------------------------------------------------------
// CursorLayer — the moving arrow + label, factored out so we can render it
// rendered inside the host container.
// -----------------------------------------------------------------------------

function CursorLayer(props: {
    layerStyle: React.CSSProperties
    visible: boolean
    arrowX: any
    arrowY: any
    arrowRotation: any
    labelX: any
    labelY: any
    labelRotation: any
    scale: any
    showLabel: boolean
    labelVisible: boolean
    color: string
    size: number
    arrowContent: React.ReactNode
    labelContent: React.ReactNode
    classNames?: ClassNames
}) {
    const {
        layerStyle,
        visible,
        arrowX,
        arrowY,
        arrowRotation,
        labelX,
        labelY,
        labelRotation,
        scale,
        showLabel,
        labelVisible,
        color,
        size,
        arrowContent,
        labelContent,
        classNames,
    } = props

    return (
        <div style={layerStyle}>
            {/* Label trails — render BEHIND the arrow so the arrow tip is
                always visually on top. */}
            {showLabel && (
                <motion.div
                    className={classNames?.label}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        x: labelX,
                        y: labelY,
                        rotate: labelRotation,
                        scale,
                        background: color,
                        borderRadius: 999,
                        // Compact pill padding scaled with Size.
                        padding: `${size * 0.12}px ${size * 0.27}px`,
                        boxShadow:
                            "0 4px 12px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)",
                        opacity: labelVisible ? 1 : 0,
                        transformOrigin: "0% 50%",
                        transition: "opacity 450ms ease",
                        willChange: "transform, opacity",
                        userSelect: "none",
                        pointerEvents: "none",
                    }}
                >
                    {labelContent}
                </motion.div>
            )}

            <motion.div
                className={classNames?.cursor}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    x: arrowX,
                    y: arrowY,
                    rotate: arrowRotation,
                    scale,
                    width: size,
                    height: size,
                    opacity: visible ? 1 : 0,
                    transformOrigin: "0% 0%", // anchor at arrow tip
                    transition: "opacity 140ms ease",
                    willChange: "transform, opacity",
                    pointerEvents: "none",
                }}
            >
                <div
                    className={classNames?.arrow}
                    style={{ width: size, height: size }}
                >
                    {arrowContent}
                </div>
            </motion.div>
        </div>
    )
}

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type ClassNames = {
    root?: string
    cursor?: string
    arrow?: string
    label?: string
    labelText?: string
}

type Props = {
    // Visual / content
    name: string
    arrow?: React.ReactNode | ((color: string) => React.ReactNode)
    label?: React.ReactNode
    color: string
    textColor: string
    size: number
    labelTiltStrength: number

    // Behavior
    showLabel: boolean

    // Offsets — flat (controllable) form.
    offsetX: number
    offsetY: number
    labelOffsetUseDefault: boolean
    labelOffsetX: number
    labelOffsetY: number

    // Press feedback
    pressScale: number

    // Programmatic-only overrides (kept in Props for spec parity).
    offset?: { x?: number; y?: number }
    labelOffset?: { x?: number; y?: number }
    classNames?: ClassNames

    style?: React.CSSProperties
    fullScreen?: boolean
    desktopOnly?: boolean
    labelDurationMs?: number
}

const COMPONENT_DEFAULTS = {
    color: "#FFFFFF",
    size: 56,
    pressScale: 0.92,
    offsetX: 0,
    offsetY: 0,
    showLabel: true,
    name: "Robert",
    textColor: "#000000",
    labelTiltStrength: 25,
    labelOffsetUseDefault: true,
    labelOffsetX: 25,
    labelOffsetY: 12,
}

const __originkitPresetProps = {
  "color": "#4CC38A",
  "size": 31,
  "pressScale": 0.92,
  "offsetX": 0,
  "offsetY": 0,
  "showLabel": true,
  "name": "Robert",
  "textColor": "#FAF6F6",
  "labelTiltStrength": 7,
  "labelOffsetUseDefault": true,
  "labelOffsetX": 25,
  "labelOffsetY": 12
};

export default function UserCursor(props: Record<string, unknown>) {
  return <__OriginkitBase_UserCursor {...({ ...__originkitPresetProps, ...props } as unknown as import("react").ComponentProps<typeof __OriginkitBase_UserCursor>)} />;
}
