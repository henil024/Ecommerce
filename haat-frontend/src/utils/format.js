import axios from "axios";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatINR = (value) => inr.format(Number(value) || 0);

const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });
export const formatDate = (value) => (value ? dateFmt.format(new Date(value)) : "—");

export const shortId = (id = "") => `#${String(id).slice(-8).toUpperCase()}`;

export const titleCase = (text = "") =>
  String(text)
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");

export const isCanceled = (error) => axios.isCancel(error) || error?.code === "ERR_CANCELED";

export function getErrorMessage(error, fallback = "Something went wrong. Try again.") {
  const serverMessage = error?.response?.data?.message;
  if (serverMessage) return serverMessage;
  if (error?.code === "ERR_NETWORK") {
    return "Can't reach the server. Check that the API is running and CORS_ORIGIN allows this site.";
  }
  return error?.message || fallback;
}

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";
