const logger = {
  info(payload, message) {
    console.log(message || '', payload || '');
  },
  error(payload, message) {
    console.error(message || '', payload || '');
  },
};

export default logger;
