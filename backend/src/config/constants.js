export const ROLE_LEVELS = Object.freeze({
  RB: 'RB',
  NR: 'NR',
  WS: 'WS',
});

export const TEMPLATE_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
});

export const SUBMISSION_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
});

export const AUDIT_ACTIONS = Object.freeze({
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  LOGIN: 'LOGIN',
  SUBMIT: 'SUBMIT',
});

export const FIELD_TYPES = Object.freeze({
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  SELECT: 'select',
  RADIO: 'radio',
  MULTI_SELECT: 'multi_select',
  TEXTAREA: 'textarea',
  EMAIL: 'email',
  CHECKBOX: 'checkbox',
  FILE_UPLOAD: 'file_upload',
});

export const AUTH_CONFIG = Object.freeze({
  ACCESS_TOKEN_EXPIRES_IN: '15m',
  REFRESH_TOKEN_EXPIRES_IN: '7d',
  REFRESH_COOKIE_NAME: 'wise_refresh_token',
});

export const ROLE_ORDER = Object.freeze({
  RB: 1,
  NR: 2,
  WS: 3,
});
