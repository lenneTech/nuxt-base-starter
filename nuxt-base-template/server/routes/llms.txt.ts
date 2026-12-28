/**
 * `/llms.txt` for AI assistants; 404 outside production and without a site URL (`server/utils/agent-files.ts`).
 * No `.get` in the file name: Nitro would then answer a `HEAD` request with 404.
 */
export default defineEventHandler((event) => {
  const { appEnv, siteUrl } = useRuntimeConfig().public;
  const origin = agentFilesOrigin({ appEnv, siteIndexable: getSiteIndexable(event), siteUrl });
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  if (!origin) {
    setResponseStatus(event, 404);
    return 'Not Found';
  }
  return buildLlmsTxt(origin);
});
