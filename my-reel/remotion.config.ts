import path from "path";
import { Config } from "@remotion/cli/config";

// 关键：告诉 Remotion 打包器，@ 指向 src 文件夹
Config.overrideBundlerConfig((config) => {
  return {
    ...config,
    resolve: {
      ...config.resolve,
      alias: {
        ...(config.resolve?.alias ?? {}),
        "@": path.join(process.cwd(), "src"),
      },
    },
  };
});