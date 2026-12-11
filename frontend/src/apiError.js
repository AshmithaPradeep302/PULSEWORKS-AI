const API_UNAVAILABLE =
  "Cannot reach the API. Start the backend with `npm run dev` in the backend folder, and make sure MongoDB is running.";

export const getApiErrorMessage = (error) => {
  const serverMessage = error.response?.data?.message;
  if (serverMessage) return serverMessage;

  if (!error.response || error.code === "ERR_NETWORK" || error.response.status >= 500) {
    return API_UNAVAILABLE;
  }

  return error.message || "Something went wrong. Please try again.";
};
