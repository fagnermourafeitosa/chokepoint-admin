// Admin 069, decision 8: the first call, from Claude Code (a harness) or from a service of the customer
// (a token exchange with the key file of the agent, Backend 027).
import { fileName } from '../access/delegation/agent-key';

export type CallWay = 'harness' | 'service';

export function claudeCodeCommand(serverName: string, mcpUrl: string) {
  // --client-id sends the Claude Code client metadata URL: the platform offers no dynamic client registration.
  return `claude mcp add --transport http --client-id https://claude.ai/oauth/claude-code-client-metadata ${serverName} ${mcpUrl}`;
}

export function serviceSnippet(agentName: string, mcpUrl: string) {
  return `import asyncio, json, time, uuid
import httpx, jwt
from fastmcp import Client

key = json.load(open("${fileName(agentName)}"))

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
