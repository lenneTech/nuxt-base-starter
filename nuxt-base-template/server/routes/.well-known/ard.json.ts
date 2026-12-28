/**
 * `/.well-known/ard.json`, which points AI assistants to `/llms.txt`; 404 wherever that file is
 * (`server/utils/agent-files.ts`). No `.get` in the file name: Nitro would then answer `HEAD` with 404.
 */
export default defineEventHandler((event) => {
  const { appEnv, siteUrl } = useRuntimeConfig().public;
  const origin = agentFilesOrigin({ appEnv, siteIndexable: getSiteIndexable(event), siteUrl });
  setResponseHeader(event, 'Content-Type', 'application/json; charset=utf-8');
  if (!origin) {
    setResponseStatus(event, 404);
    return { error: 'Not Found' };
  }
  return buildArdManifest(origin);
});
