export const isTerminalQueryError = (error: unknown) => {
  if (typeof error !== 'object' || error === null || !('status' in error)) {
    return false;
  }

  return error.status === 403 || error.status === 404;
};
