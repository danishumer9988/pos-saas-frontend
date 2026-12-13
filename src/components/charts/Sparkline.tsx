
import { useTheme } from '@mui/material/styles';

interface SparklineProps {
  values?: number[];
  positive?: boolean;
  width?: number;
  height?: number;
}

export function Sparkline({
  values = [],
  positive = true,
  width = 84,
  height = 28,
}: SparklineProps) {
  const theme = useTheme();

  // Ensure values is a valid array of finite numbers.
  const safeValues = Array.isArray(values)
    ? values.filter(
        (value): value is number =>
          typeof value === 'number' && Number.isFinite(value)
      )
    : [];

  if (safeValues.length === 0) return null;

  const max = Math.max(...safeValues, 1);
  const min = Math.min(...safeValues, 0);
  const span = max - min || 1;

  const step =
    safeValues.length > 1
      ? width / (safeValues.length - 1)
      : width;

  const points = safeValues.map((value, index) => {
    const x = index * step;
    const y =
      height - ((value - min) / span) * (height - 4) - 2;

    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const color = positive
    ? theme.palette.success.main
    : theme.palette.error.main;

  const area = `0,${height} ${points.join(' ')} ${width},${height}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <polygon
        points={area}
        fill={color}
        opacity={0.12}
      />

      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
    </svg>
  );
}
