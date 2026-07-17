const sendSuccess = (res, data) => {
  return res.json({ data });
};

const sendError = (res, code, message, status = 400) => {
  return res.status(status).json({ error: { code, message } });
};

module.exports = { sendSuccess, sendError };
