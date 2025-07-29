function getEnv(envKey: string): string {
  const env = process.env[envKey];

  if (env == undefined)
    throw new Error(`Missing ${envKey} environment variable.`);

  return env;
}

function getEnvList(envKeyList: string[]): string[] {
  return envKeyList.map((envKey: string) => getEnv(envKey));
}

export { getEnv, getEnvList };
