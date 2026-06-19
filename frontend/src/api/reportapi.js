const API_BASE =
  "http://localhost:4000/api/reports";

/*
 * Get all templates
 */
export const getTemplates =
  async () => {

    const response =
      await fetch(
        `${API_BASE}/templates`
      );

    if (!response.ok) {
      throw new Error(
        "Failed to load templates"
      );
    }

    return response.json();
};

/*
 * Get template fields
 */
export const getTemplateFields =
  async (templateId) => {

    const response =
      await fetch(
        `${API_BASE}/template/${templateId}/fields`
      );

    if (!response.ok) {
      throw new Error(
        "Failed to load fields"
      );
    }

    return response.json();
};

/*
 * Generate report
 */
export const generateReport = async (
  templateId,
  fields,
  filters,
  workshopId
) => {
  const response = await fetch(
    `${API_BASE}/generate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        templateId,
        fields,
        filters,
        workshopId
      })
    }
  );

  if (!response.ok) {
    throw new Error(
      "Failed to generate report"
    );
  }

  return response.json();
};
export const getTemplateWorkshops = async (templateId) => {
  const response = await fetch(
    `http://localhost:4000/api/reports/template/${templateId}/workshops`
  );
  return await response.json();
};