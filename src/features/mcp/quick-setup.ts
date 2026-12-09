// Admin 069, decision 9: the quick setup of an MCP server, one example per framework, with the issuer, the
// JWKS and the audience of the environment in place: Python (FastMCP) and TypeScript (official MCP SDK).
// More frameworks come through the same list.

export type Framework = 'fastmcp' | 'typescript';

export const frameworks: { value: Framework; label: string }[] = [
  { value: 'fastmcp', label: 'Python · FastMCP' },
  { value: 'typescript', label: 'TypeScript · MCP SDK' },
];

type Values = { issuer: string; jwksUri: string; audience: string };

export function snippet(framework: Framework, { issuer, jwksUri, audience }: Values) {
  if (framework === 'fastmcp') return `from fastmcp import FastMCP
from fastmcp.server.auth.providers.jwt import JWTVerifier
from fastmcp.server.dependencies import get_access_token

auth = JWTVerifier(
    jwks_uri="${jwksUri}",
    issuer="${issuer}",
    audience="${audience}",
    algorithm="ES256",
)
mcp = FastMCP("issues", auth=auth)

@mcp.tool
def move_issue(repository: str, issue_number: int, column: str) -> str:
    claims = get_access_token().claims
    person = claims["sub"]          # who delegated
    agent = claims["act"]["sub"]    # which agent acts
    return f"{agent} moved #{issue_number} in {repository} for {person}"

mcp.run(transport="http", port=8000)`;
  return `import express from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

const keys = createRemoteJWKSet(new URL("${jwksUri}"));
const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
  let claims;
  try {
    ({ payload: claims } = await jwtVerify(token, keys, {
      issuer: "${issuer}",
      audience: "${audience}",
      algorithms: ["ES256"],
    }));
  } catch {
    res.status(401).set("WWW-Authenticate", "Bearer").end();
    return;
  }
  const server = new McpServer({ name: "issues", version: "1.0.0" });
  server.registerTool(
    "move_issue",
    { inputSchema: { repository: z.string(), issue_number: z.number(), column: z.string() } },
    async ({ repository, issue_number }) => {
      const person = claims.sub;                      // who delegated
      const agent = (claims.act as { sub: string }).sub; // which agent acts
      return { content: [{ type: "text", text: \`\${agent} moved #\${issue_number} in \${repository} for \${person}\` }] };
    },
  );
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.listen(8000);`;
}
