import React, { useState } from 'react';

export default function TrendLineChart({
  title = 'Incident Activity Trend',
  subtitle = 'Last 14 days incident velocity',
  data = [], // Array of { date: 'YYYY-MM-DD', count: Number, critical?: Number }
  lineColor = '#4f46e5',
  areaColor = '#e0e7ff',
  height = 180
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="h-40 flex items-center justify-center text-xs text-slate-400 font-medium">
          No historical data recorded in this period
        </div>
      </div>
    );
  }

  // Calculate coordinates
  const counts = data.map((d) => Number(d.count) || 0);
  const maxVal = Math.max(...counts, 5); // At least 5 for scale
  const minVal = 0;

  const paddingX = 30;
  const paddingY = 24;
  const chartWidth = 500;
  const chartHeight = height;
  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / Math.max(data.length - 1, 1)) * innerWidth;
    const y = chartHeight - paddingY - ((d.count - minVal) / (maxVal - minVal)) * innerHeight;
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x},${chartHeight - paddingY} L ${points[0].x},${chartHeight - paddingY} Z`
    : '';

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="text-right">
          <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
            Peak: {maxVal} / day
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto overflow-visible"
        >
          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = chartHeight - paddingY - ratio * innerHeight;
            const val = Math.round(minVal + ratio * (maxVal - minVal));
            return (
              <g key={ratio}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={paddingX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[9px] fill-slate-400 font-mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area gradient fill */}
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.25" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <path d={areaD} fill="url(#areaGradient)" />

          {/* Line stroke */}
          <path
            d={pathD}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data points */}
          {points.map((pt, idx) => (
            <g key={idx} className="cursor-pointer">
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 5 : 3.5}
                fill={hoveredIdx === idx ? '#4338ca' : '#ffffff'}
                stroke={lineColor}
                strokeWidth="2"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="transition-all duration-200"
              />
            </g>
          ))}
        </svg>

        {/* Floating tooltip */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div
            className="absolute -top-3 bg-slate-900 text-white text-[11px] rounded-lg px-2.5 py-1.5 pointer-events-none shadow-lg transform -translate-x-1/2 -translate-y-full z-10 transition-all font-mono"
            style={{
              left: `${(points[hoveredIdx].x / chartWidth) * 100}%`
            }}
          >
            <div className="font-bold text-indigo-300">{points[hoveredIdx].date}</div>
            <div>{points[hoveredIdx].count} incidents reported</div>
            {points[hoveredIdx].critical > 0 && (
              <div className="text-rose-400">({points[hoveredIdx].critical} critical)</div>
            )}
          </div>
        )}

        {/* Date labels on bottom */}
        <div className="flex justify-between items-center px-6 pt-2 text-[10px] font-mono text-slate-400">
          <span>{data[0]?.date || ''}</span>
          <span>{data[Math.floor(data.length / 2)]?.date || ''}</span>
          <span>{data[data.length - 1]?.date || ''}</span>
        </div>
      </div>
    </div>
  );
}
