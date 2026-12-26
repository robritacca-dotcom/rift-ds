import { ReferenceLine } from 'recharts';

/** A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews. */
export interface ChartMarker {
  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */
  at: string | number;
  /** A few words over the line: "Today". Left out, the line stands alone. */
  label?: string;
}

/** The room over the plot a marker's label needs, in pixels: the chart's own top margin when no marker is labelled. */
export const markerHeadroom = (markers: readonly ChartMarker[] | undefined, textSize: number, base: number): number =>
  markers?.some((marker) => marker.label) ? Math.max(base, Math.round(textSize * 1.75)) : base;

/**
 * The markers as recharts draws them, for a cartesian chart's children: a
 * dashed line across the plot at each category, in the axis text's colour so
 * it reads as a note on the chart and never as a series, with its label over
 * it. `sideways` is a chart whose categories run down the side (a bar chart
 * laid horizontally), where the line runs across.
 */
export function chartMarkers(markers: readonly ChartMarker[] | undefined, { sideways = false, color, textSize }: { sideways?: boolean; color: string; textSize: number }) {
  return (markers ?? []).map((marker) => (
    <ReferenceLine
      key={`marker-${String(marker.at)}`}
      {...(sideways ? { y: marker.at } : { x: marker.at })}
      stroke={color}
      strokeDasharray="4 4"
      label={marker.label ? { value: marker.label, position: sideways ? 'insideTopRight' : 'top', fill: color, fontSize: textSize } : undefined}
    />
  ));
}
