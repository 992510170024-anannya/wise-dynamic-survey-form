import { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useRole } from '../../hooks/useRole.js';

const COLORS = ['#C8102E', '#1B6B3A', '#F5A623'];

/**
 * Renders the reporting dashboard and charts.
 * @returns {JSX.Element}
 */
function ReportDashboard() {
  const { api } = useAuth();
  const { isWS } = useRole();
  const [summary, setSummary] = useState(null);
  const [byOrg, setByOrg] = useState([]);
  const [byMonth, setByMonth] = useState([]);
  const [numericCards, setNumericCards] = useState([]);

  useEffect(() => {
    api.get('/api/dashboard/summary').then((response) => setSummary(response.data.data));
    api.get('/api/dashboard/submissions-by-org').then((response) => setByOrg(response.data.data));
    api.get('/api/dashboard/submissions-by-month').then((response) => setByMonth(response.data.data));
    api.get('/api/dashboard/numeric-fields').then(async (response) => {
      const cards = await Promise.all(
        response.data.data.slice(0, 4).map(async (item) => {
          const aggregateResponse = await api.get(`/api/dashboard/field-aggregate/${item.template_id}/${item.field_id}`);
          return { ...item, ...aggregateResponse.data.data };
        })
      );
      setNumericCards(cards);
    });
  }, [api]);

  return (
    <AppLayout>
      <PageHeader
        title="Reports"
        subtitle={isWS ? 'Monitor your workshop response history and reporting health.' : 'Track submission flow, status mix, and numeric field performance across your reporting scope.'}
      />
      <div className="report-grid">
        <div className="report-card">
          <div className="card-heading">
            <div>
              <h3>Submission Per Workshop</h3>
              <p>Workshop-wise totals for the visible organizational scope.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byOrg}>
              <XAxis dataKey="org_code" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="submissions" fill="#C8102E" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="report-card">
          <div className="card-heading">
            <div>
              <h3>Monthly Submission Trend</h3>
              <p>Last available 12-month reporting movement.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={byMonth}>
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="submissions" stroke="#1B6B3A" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="report-card">
          <div className="card-heading">
            <div>
              <h3>Submission Status</h3>
              <p>Draft, submitted, and reviewed composition.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={summary?.statusCounts || []} dataKey="count" nameKey="status" outerRadius={90} innerRadius={48}>
                {(summary?.statusCounts || []).map((entry, index) => <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card-grid">
        {numericCards.map((card) => (
          <div key={`${card.template_id}-${card.field_id}`} className="card metric-card rail-metric">
            <span>{card.template_name}</span>
            <strong>{card.field_label}</strong>
            <p>Min {Number(card.min_value || 0).toFixed(2)} / Max {Number(card.max_value || 0).toFixed(2)} / Avg {Number(card.avg_value || 0).toFixed(2)}</p>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}

export default ReportDashboard;
