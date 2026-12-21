import { bindings, defineConfig, exports, triggers } from "cf/config";

const name = "cureation-v2";

export default defineConfig({
  worker: {
    name,
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/worker.ts",
    workersDev: true,
    previewUrls: false,
    observability: {
      enabled: true,
      redactQueryString: true,
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
    triggers: [triggers.scheduled({ schedule: "* * * * *" })],
    env: {
      DB: bindings.d1({ name, id: "553fb349-d550-4f57-a098-c19ed67ac477" }),
      SESSION: bindings.kv({ id: "db3b71a12da64229b13c74e220b07da9" }),
      CUREATION_SETUP_KEY: bindings.secret(),
      EMDASH_ENCRYPTION_KEY: bindings.secret(),
      MEDIA: bindings.r2({ name: name + "-media" }),
      EMDASH_ROOMS: bindings.durableObject({ worker: name, exportName: "EmDashRoom" }),
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
