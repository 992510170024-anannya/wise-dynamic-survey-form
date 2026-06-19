import { useEffect, useState } from "react";
import AppLayout from "../../components/layout/AppLayout.jsx";
import PageHeader from "../../components/layout/PageHeader.jsx";
import {
  getTemplates,
  getTemplateFields,
  generateReport,
  getTemplateWorkshops,
} from "../../api/reportapi";

export default function ReportDashboard() {
  const [fields, setFields] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [selectedFields, setSelectedFields] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState("");
  const [filters, setFilters] = useState({});

  const [workshops, setWorkshops] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState("");

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await getTemplates();
      setTemplates(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadWorkshops = async (templateId) => {
    if (!templateId) {
      setWorkshops([]);
      return;
    }

    try {
      const data = await getTemplateWorkshops(templateId);
      setWorkshops(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadFields = async () => {
    if (!templateId) return alert("Please select template");

    const data = await getTemplateFields(templateId);
    setFields(Array.isArray(data) ? data : data?.fields || []);
  };

  const loadReport = async () => {
    if (!templateId) return alert("Please select template");

    const data = await generateReport(
      templateId,
      selectedFields,
      filters,
      selectedWorkshop
    );

    setReportData(
      Array.isArray(data) ? data : data?.data || []
    );
};
 const downloadCSV = () => {
    if (reportData.length === 0) {
      alert("No report data available");
      return;
    }

    const headers = Object.keys(reportData[0]);

    const csvRows = [
      headers.join(","),
      ...reportData.map((row) =>
        headers
          .map((header) => `"${row[header] ?? ""}"`)
          .join(",")
      ),
    ];

    const csvContent = csvRows.join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `WISE_Report_${Date.now()}.csv`;
    link.click();

    window.URL.revokeObjectURL(url);
};
  return (
    <AppLayout>
      <PageHeader
        title="WISE Report Dashboard"
        subtitle="Generate and analyze reports"
      />

      <div className="card report-card">
        <div className="filter-toolbar">
          <div className="filter-group grow">
            <label>Select Template</label>

            <select
              value={templateId}
              onChange={(e) => {
                const newTemplateId = e.target.value;

                setTemplateId(newTemplateId);

                // Clear previous template data
                setFields([]);
                setSelectedFields([]);
                setFilters({});
                setReportData([]);
                setSelectedWorkshop("");

                loadWorkshops(newTemplateId);
              }}
            >
              <option value="">Select Template</option>

              {templates.map((template) => (
                <option
                  key={template.template_id}
                  value={template.template_id}
                >
                  {template.template_name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group grow">
            <label>Select Workshop</label>

            <select
              value={selectedWorkshop}
              onChange={(e) => setSelectedWorkshop(e.target.value)}
            >
              <option value="">All Workshops</option>

              {workshops.map((workshop) => (
                <option
                  key={workshop.org_id}
                  value={workshop.org_id}
                >
                  {workshop.org_desc}
                </option>
              ))}
            </select>
          </div>

          <button
            className="button button-secondary"
            onClick={loadFields}
          >
            Load Fields
          </button>

          <button
            className="button button-primary"
            onClick={loadReport}
          >
            Generate Report
          </button>
                    <button
            className="button button-secondary"
            onClick={downloadCSV}
          >
            Download Report
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "24px",
          alignItems: "start",
        }}
      >
        <div className="card report-card">
          <h3>Available Fields</h3>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {fields.map((field) => (
              <label
                key={field.field_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  style={{
                    width: "18px",
                    height: "18px",
                    margin: 0,
                    flexShrink: 0,
                  }}
                  checked={selectedFields.includes(field.field_key)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedFields((prev) => [
                        ...prev,
                        field.field_key,
                      ]);
                    } else {
                      setSelectedFields((prev) =>
                        prev.filter(
                          (f) => f !== field.field_key
                        )
                      );
                    }
                  }}
                />
                <span>{field.field_label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="card report-card">
          <h3>Filters</h3>

          <div style={{ display: "grid", gap: "12px" }}>
            {fields.map((field) => (
              <div key={field.field_id}>
                <label>{field.field_label}</label>
                <input
                  type="text"
                  value={filters[field.field_key] || ""}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      [field.field_key]: e.target.value,
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card report-card table-card">
        <h3>Report Data</h3>
        {reportData.length > 0 ? (
          <table>
            <thead>
              <tr>
                {Object.keys(reportData[0]).map((key) => (
                  <th key={key}>
  {key === "workshop_name"
    ? "Workshop Name"
    : key}
</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.map((row, index) => (
                <tr key={index}>
                  {Object.keys(row).map((key) => (
                    <td key={key}>{row[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No data found.</p>
        )}
      </div>
    </AppLayout>
  );
}
