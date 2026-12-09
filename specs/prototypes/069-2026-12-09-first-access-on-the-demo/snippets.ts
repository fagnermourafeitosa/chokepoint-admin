// Admin 069 prototype: the quick setup of the first MCP server, one example per framework.
// Each example has the issuer, the JWKS and the audience of the Sandbox already in place.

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

// Admin 069 prototype: the first call, from Claude Code or from a service of the customer.
export type CallWay = 'harness' | 'service';

export function claudeCodeCommand(serverName: string, mcpUrl: string) {
  // --client-id sends the Claude Code client metadata URL: the platform offers no dynamic client registration.
  return `claude mcp add --transport http --client-id https://claude.ai/oauth/claude-code-client-metadata ${serverName} ${mcpUrl}`;
}

export function serviceSnippet(agentName: string, mcpUrl: string) {
  return `import asyncio, json, time, uuid
import httpx, jwt
from fastmcp import Client

key = json.load(open("${agentName}.chokepoint.json"))

# 1. The token of your service, from your identity provider
service_token = httpx.post("<your identity provider token endpoint>", data={
    "grant_type": "client_credentials",
    "client_id": "<service client ID>",
    "client_secret": "<service client secret>",
}).json()["access_token"]

# 2. Exchange it for a token of 5 minutes, signed with the agent key
now = int(time.time())
assertion = jwt.encode(
    {"iss": key["client_id"], "sub": key["client_id"], "aud": key["token_endpoint"],
     "jti": str(uuid.uuid4()), "iat": now, "exp": now + 60},
    key["private_key"], algorithm=key["alg"], headers={"kid": key["kid"]},
)
token = httpx.post(key["token_endpoint"], data={
    "grant_type": "urn:ietf:params:oauth:grant-type:token-exchange",
    "subject_token": service_token,
    "subject_token_type": "urn:ietf:params:oauth:token-type:access_token",
    "client_id": key["client_id"],
    "client_assertion_type": "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
    "client_assertion": assertion,
}).json()["access_token"]

# 3. Call a tool through the platform
async def main():
    async with Client("${mcpUrl}", auth=token) as client:
        print(await client.list_tools())

asyncio.run(main())`;
}
