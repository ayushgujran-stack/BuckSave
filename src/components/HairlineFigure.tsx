import { useEffect, useRef, type CSSProperties } from 'react'
import {
  mountLedgerRiffle,
  mountSavingsPillars,
  type FigureHandle,
  type LedgerRiffleProps,
  type SavingsPillarsProps,
} from '../lib/hairlineFigures'
import { inject } from '../lib/hairlineKernel'

export type HairlineFigureKind = 'savings-pillars' | 'ledger-riffle'

interface HairlineFigureBaseProps {
  figure: HairlineFigureKind
  label?: string
  accent?: string
  className?: string
  autoTour?: boolean
}

export type HairlineFigureProps =
  | (HairlineFigureBaseProps & {
      figure: 'savings-pillars'
      progressRatio: number
      currentValue?: number
      targetValue?: number
      totalPillars?: number
      onSelectStep?: (stepIndex: number) => void
    })
  | (HairlineFigureBaseProps & {
      figure: 'ledger-riffle'
      activeCategoryIndex?: number | null
      onSelectCategory?: (index: number) => void
    })

export function HairlineFigure(props: HairlineFigureProps) {
  const { figure, label, accent, className, autoTour } = props
  const stageRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const readRef = useRef<HTMLSpanElement | null>(null)
  const handleRef = useRef<
    FigureHandle<SavingsPillarsProps> | FigureHandle<LedgerRiffleProps> | null
  >(null)
  const latestPropsRef = useRef(props)

  const totalPillars = figure === 'savings-pillars' ? props.totalPillars : undefined

  useEffect(() => {
    latestPropsRef.current = props
  })

  useEffect(() => {
    const stage = stageRef.current
    const svg = svgRef.current
    if (!stage || !svg) return

    inject(document)

    const read = (text: string): void => {
      if (readRef.current) {
        readRef.current.textContent = text
      }
    }

    const current = latestPropsRef.current
    if (current.figure === 'savings-pillars') {
      const h = mountSavingsPillars(
        { stage, svg, read },
        {
          progressRatio: current.progressRatio,
          currentValue: current.currentValue,
          targetValue: current.targetValue,
          totalPillars: current.totalPillars,
          onSelectStep: current.onSelectStep,
          autoTour: current.autoTour,
        },
      )
      handleRef.current = h
      return () => {
        h.destroy()
        if (handleRef.current === h) handleRef.current = null
      }
    }

    const h = mountLedgerRiffle(
      { stage, svg, read },
      {
        activeCategoryIndex: current.activeCategoryIndex,
        onSelectCategory: current.onSelectCategory,
        autoTour: current.autoTour,
      },
    )
    handleRef.current = h
    return () => {
      h.destroy()
      if (handleRef.current === h) handleRef.current = null
    }
  }, [figure, autoTour, totalPillars])

  const progressRatio = props.figure === 'savings-pillars' ? props.progressRatio : undefined
  const currentValue = props.figure === 'savings-pillars' ? props.currentValue : undefined
  const targetValue = props.figure === 'savings-pillars' ? props.targetValue : undefined
  const onSelectStep = props.figure === 'savings-pillars' ? props.onSelectStep : undefined
  const activeCategoryIndex =
    props.figure === 'ledger-riffle' ? props.activeCategoryIndex : undefined
  const onSelectCategory = props.figure === 'ledger-riffle' ? props.onSelectCategory : undefined

  useEffect(() => {
    const h = handleRef.current
    if (!h?.update) return
    if (figure === 'savings-pillars' && progressRatio !== undefined) {
      ;(h as FigureHandle<SavingsPillarsProps>).update?.({
        progressRatio,
        currentValue,
        targetValue,
        totalPillars,
        onSelectStep,
        autoTour,
      })
    } else if (figure === 'ledger-riffle') {
      ;(h as FigureHandle<LedgerRiffleProps>).update?.({
        activeCategoryIndex,
        onSelectCategory,
        autoTour,
      })
    }
  }, [
    figure,
    progressRatio,
    currentValue,
    targetValue,
    totalPillars,
    onSelectStep,
    activeCategoryIndex,
    onSelectCategory,
    autoTour,
  ])

  const defaultHi =
    figure === 'savings-pillars' ? 'var(--color-accent, #4cc38a)' : '#fafafa'
  const stageStyle = {
    '--hairline-plate': '#131316',
    '--hairline-hi': accent ?? defaultHi,
    '--hairline-edge': '#71717a',
    '--hairline-mid': '#3f3f46',
    '--hairline-lo': '#27272a',
  } as CSSProperties

  const ariaLabel =
    label ??
    (figure === 'savings-pillars'
      ? 'Interactive isometric savings milestone pillars'
      : 'Interactive isometric category ledger cards')

  return (
    <div
      ref={stageRef}
      data-hairline={figure}
      role="img"
      aria-label={ariaLabel}
      style={stageStyle}
      className={className ? `relative w-full ${className}` : 'relative w-full'}
    >
      {label ? (
        <span className="pointer-events-none absolute top-2.5 left-3 z-10 font-mono text-[11px] leading-none tracking-[0.02em] text-[#8a8a93]">
          {label}
        </span>
      ) : null}
      <span
        ref={readRef}
        data-hairline-read=""
        className="pointer-events-none absolute top-2.5 right-3 z-10 font-mono text-[11px] leading-none tracking-[0.02em] text-[#fafafa] tabular-nums"
      >
        rest
      </span>
      <svg ref={svgRef} viewBox="0 0 400 320" aria-hidden="true" />
    </div>
  )
}
