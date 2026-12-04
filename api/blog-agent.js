import { handleBlogAgentRequest } from "../server/blogAgentHandler.js";

export default async function handler(req, res) {
  await handleBlogAgentRequest(req, res);
}
