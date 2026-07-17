# AI Report Analytics

The Reports page includes a chart recommendation action:

```txt
POST /api/reports/chart-suggestions
```

The endpoint is protected by the same authentication middleware as the existing report APIs and applies the same organization scope rules before building analytics.

## Environment

Add these optional settings to `backend/.env`:

```env
HUGGINGFACE_API_KEY=your_hugging_face_token
HF_ANALYTICS_MODEL=google/flan-t5-large
```

If `HUGGINGFACE_API_KEY` is missing or the provider is unavailable, the backend returns rule-based recommendations instead of failing the page.

## Request Shape

```json
{
  "templateId": 1,
  "fields": ["units_completed", "target_units"],
  "filters": {},
  "workshopId": "",
  "periodMonth": "",
  "periodYear": "2026",
  "status": "SUBMITTED"
}
```

## Response Shape

```json
{
  "template": {
    "templateId": 1,
    "templateName": "Monthly Workshop Production Report",
    "fieldCount": 6
  },
  "submissionCount": 48,
  "source": "huggingface",
  "model": "google/flan-t5-large",
  "recommendations": [
    {
      "chartType": "line",
      "title": "Units Completed trend by month",
      "xAxis": "Month",
      "yAxis": "Units Completed",
      "reason": "Monthly trend data is available.",
      "fields": ["units_completed"]
    }
  ],
  "insights": [],
  "warnings": []
}
```

The provider prompt receives only aggregated counts, summaries, and trend metrics. Raw submission rows are not sent to Hugging Face.