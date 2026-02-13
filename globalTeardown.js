import { generateDashboard } from "./utils/helpers.js";

export default async function globalTeardown() {
  generateDashboard();
}
