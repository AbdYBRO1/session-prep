import { useMemo } from 'react';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ReferenceLine,
} from 'recharts';

export default function MathChart({ rawConfig }) {
    const { parsed, data, error } = useMemo(() => {
        let obj;
        try {
            obj = JSON.parse(rawConfig);
        } catch (e) {
            return { parsed: null, data: [], error: `JSON қатесі: ${e.message}` };
        }

        if (Array.isArray(obj.points)) {
            if (obj.points.length === 0) {
                return { parsed: obj, data: [], error: 'points массиві бос.' };
            }
            return { parsed: obj, data: obj.points, error: null };
        }

        // 2. Егер ИИ Chart.js форматын жіберсе (data.labels + data.datasets)
        if (Array.isArray(obj.data?.labels) && Array.isArray(obj.data?.datasets?.[0]?.data)) {
            const ds = obj.data.datasets[0];
            const converted = obj.data.labels
                .map((label, i) => ({
                    x: Number.isFinite(Number(label)) ? Number(label) : label,
                    y: Number(ds.data[i]),
                }))
                .filter((pt) => Number.isFinite(pt.y));

            if (converted.length > 0) {
                return {
                    parsed: { ...obj, title: obj.title || ds.label || '' },
                    data: converted,
                    error: null,
                };
            }
        }

        if (typeof obj.expr === 'string') {
            const min = obj.xMin ?? -5;
            const max = obj.xMax ?? 5;
            const step = obj.step ?? 0.25;
            if (step <= 0) {
                return { parsed: obj, data: [], error: 'step мәні 0-ден үлкен болуы керек.' };
            }

            const result = [];
            try {
                const fn = new Function('x', `with (Math) { return (${obj.expr}); }`);
                for (let x = min; x <= max + step / 10; x += step) {
                    const roundedX = Number(x.toFixed(3));
                    const y = fn(roundedX);
                    if (Number.isFinite(y)) {
                        result.push({ x: roundedX, y: Number(y.toFixed(3)) });
                    }
                }
                if (result.length === 0) {
                    return { parsed: obj, data: [], error: 'Формула бойынша бірде-бір нүкте есептелмеді.' };
                }
                return { parsed: obj, data: result, error: null };
            } catch (e) {
                return { parsed: obj, data: [], error: `Формула қатесі (expr): ${e.message}` };
            }
        }

        return { parsed: obj, data: [], error: 'JSON ішінде expr немесе points өрісі жоқ.' };
    }, [rawConfig]);


    if (error) {
        return (
            <div className="p-3 my-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300 space-y-1">
                <div className="font-bold">График қатесі: {error}</div>
                <pre className="opacity-75 whitespace-pre-wrap break-all">{String(rawConfig)}</pre>
            </div>
        );
    }

    return (
        <div className="my-4 p-4 rounded-2xl bg-slate-900/80 border border-slate-700/60">
            {parsed.title && (
                <div className="text-sm font-bold text-slate-200 text-center mb-3">
                    {parsed.title}
                </div>
            )}

            <div className="w-full h-64">
                <ResponsiveContainer height="100%" width="100%">
                    <LineChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
                        <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                        <XAxis
                            dataKey="x"
                            type="number"
                            domain={['auto', 'auto']}
                            stroke="#94a3b8"
                            tick={{ fill: '#cbd5e1', fontSize: 12 }}
                            label={{ value: parsed.xLabel, position: 'insideBottom', offset: -10, fill: '#e2e8f0', fontSize: 12 }}
                        />
                        <YAxis
                            stroke="#94a3b8"
                            tick={{ fill: '#cbd5e1', fontSize: 12 }}
                            label={{ value: parsed.yLabel, angle: -90, position: 'insideLeft', fill: '#e2e8f0', fontSize: 12 }}
                        />
                        <ReferenceLine x={0} stroke="#64748b" strokeWidth={1.5} />
                        <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.5} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#334155',
                                border: '1px solid #020617',
                                borderRadius: '10px',
                                fontSize: '12px',
                            }}
                        />
                        <Line
                            type="monotone"
                            dataKey="y"
                            stroke={parsed.color || '#818cf8'}
                            strokeWidth={2.5}
                            dot={parsed.showDots || false}
                            activeDot={{ r: 5 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}