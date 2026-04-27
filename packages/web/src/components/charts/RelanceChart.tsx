'use client';

import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

interface DailyData { date: string; success: number; erreur: number; }
interface TransportData { name: string; value: number; }

interface RelanceChartProps {
  dailyData: DailyData[];
  transportData: TransportData[];
  successRate: number;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b'];

const tooltipStyle = {
  background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '8px', color: '#f1f5f9', fontSize: '0.8125rem',
};

export default function RelanceChart({ dailyData, transportData, successRate }: RelanceChartProps) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

      {/* Area chart — activité 7 jours */}
      <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px 20px 12px', gridColumn: '1 / -1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>Activité des relances</div>
            <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>7 derniers jours</div>
          </div>
          <div style={{ display: 'flex', gap: '16px', fontSize: '0.8125rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }} />
              Succès
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
              Erreurs
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={dailyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gSuccess" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="gError" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.12}/>
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="success" stroke="#3b82f6" strokeWidth={2} fill="url(#gSuccess)" name="Succès" />
            <Area type="monotone" dataKey="erreur" stroke="#ef4444" strokeWidth={2} fill="url(#gError)" name="Erreurs" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bar chart — par transport */}
      <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px 20px 12px' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a', marginBottom: '4px' }}>Par type de transport</div>
        <div style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: '20px' }}>Relances envoyées</div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={transportData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="value" name="Relances" radius={[6, 6, 0, 0]}>
              {transportData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Pie chart — taux de succès */}
      <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a', marginBottom: '4px', alignSelf: 'flex-start' }}>Taux de succès</div>
        <div style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: '16px', alignSelf: 'flex-start' }}>Global</div>
        <div style={{ position: 'relative', width: 160, height: 160 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={[{ value: successRate }, { value: 100 - successRate }]} cx="50%" cy="50%" innerRadius={52} outerRadius={72} startAngle={90} endAngle={-270} dataKey="value" strokeWidth={0}>
                <Cell fill="#10b981" />
                <Cell fill="#f1f5f9" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{successRate}%</span>
            <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>succès</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '0.8125rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />Succès
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f1f5f9', border: '1px solid #e2e8f0', display: 'inline-block' }} />Échecs
          </span>
        </div>
      </div>

    </div>
  );
}
